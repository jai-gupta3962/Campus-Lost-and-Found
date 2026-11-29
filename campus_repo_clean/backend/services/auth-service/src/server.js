const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const db = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || process.env.AUTH_SERVICE_PORT || 5001;

// Global Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Root Information Endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Campus Lost & Found - Auth Service',
    version: '1.0.0',
    documentation: '/api/auth',
    healthCheck: '/health',
    readinessCheck: '/ready',
    timestamp: new Date().toISOString(),
  });
});

// Liveness Health Check API
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    service: 'auth-service',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Deep Readiness Health Check API (Database connectivity probe)
app.get('/ready', async (req, res) => {
  const dbHealth = await db.checkDbConnection();
  const isReady = dbHealth.connected;

  res.status(isReady ? 200 : 503).json({
    status: isReady ? 'READY' : 'DEGRADED',
    service: 'auth-service',
    database: dbHealth,
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);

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
    console.log(`[Auth Service] Running on http://localhost:${PORT}`);
    console.log(`[Auth Service] Health Check: http://localhost:${PORT}/health`);
    console.log(`[Auth Service] Readiness Check: http://localhost:${PORT}/ready`);
  });
}

module.exports = app;
