const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../../../.env') });

const db = require('./config/db');
const claimRoutes = require('./routes/claim.routes');
const reportRoutes = require('./routes/report.routes');
const adminRoutes = require('./routes/admin.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || process.env.CLAIM_SERVICE_PORT || 5003;

// Global Middleware
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());

// Root Information Endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Campus Lost & Found - Claim, Report & Admin Service',
    version: '1.0.0',
    documentation: {
      claims: '/api/claims',
      reports: '/api/reports',
      admin: '/api/admin',
    },
    healthCheck: '/health',
    readinessCheck: '/ready',
    timestamp: new Date().toISOString(),
  });
});

// Liveness Health Check API
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'UP',
    service: 'claim-service',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Deep Readiness Health Check API (Database probe)
app.get('/ready', async (req, res) => {
  const dbHealth = await db.checkDbConnection();
  const isReady = dbHealth.connected;

  res.status(isReady ? 200 : 503).json({
    status: isReady ? 'READY' : 'DEGRADED',
    service: 'claim-service',
    database: dbHealth,
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/claims', claimRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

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
    console.log(`[Claim Service] Running on http://localhost:${PORT}`);
    console.log(`[Claim Service] Health Check: http://localhost:${PORT}/health`);
    console.log(`[Claim Service] Readiness Check: http://localhost:${PORT}/ready`);
  });
}

module.exports = app;
