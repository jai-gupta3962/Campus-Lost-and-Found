const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const db = require('./config/db');
const cache = require('./config/cache');
const itemRoutes = require('./routes/item.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || process.env.ITEM_SERVICE_PORT || 5002;
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Global Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Root Information Endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Campus Lost & Found - Item Service',
    version: '1.0.0',
    documentation: '/api/items',
    healthCheck: '/health',
    readinessCheck: '/ready',
    timestamp: new Date().toISOString(),
  });
});

// Liveness Health Check API
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    service: 'item-service',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Deep Readiness Health Check API (Database & Cache connectivity probe)
app.get('/ready', async (req, res) => {
  const [dbHealth, redisHealth] = await Promise.all([
    db.checkDbConnection(),
    cache.checkRedisConnection(),
  ]);

  const isDbReady = dbHealth.connected;
  const isRedisReady = redisHealth.connected;

  res.status(isDbReady ? 200 : 503).json({
    status: isDbReady ? (isRedisReady ? 'READY' : 'DEGRADED_CACHE') : 'DEGRADED',
    service: 'item-service',
    database: dbHealth,
    cache: redisHealth,
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/items', itemRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized Error Handler
app.use(errorHandler);

// Start Server
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`[Item Service] Running on http://localhost:${PORT}`);
    console.log(`[Item Service] Health Check: http://localhost:${PORT}/health`);
    console.log(`[Item Service] Readiness Check: http://localhost:${PORT}/ready`);
  });
}

module.exports = app;
