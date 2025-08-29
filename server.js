require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

// Routes
const checkoutRoutes = require('./routes/checkout');
const webhookRoutes = require('./routes/webhook');
const healthRoutes = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware de seguridad
app.use(helmet());

// CORS configurado para tu dominio
app.use(cors({
  origin: [
    'https://subscriptor.agenciadevoz.com',
    'http://localhost:5173', // Para desarrollo
    'http://localhost:3000'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware para webhooks (RAW body)
app.use('/api/webhook', express.raw({ type: 'application/json' }));

// Middleware para el resto (JSON)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api', healthRoutes);
app.use('/api', checkoutRoutes);
app.use('/api/webhook', webhookRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Stripe Micro API - Agencia de Voz',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: 'GET /api/health',
      config: 'GET /api/config',
      checkout: 'POST /api/create-checkout-session',
      portal: 'POST /api/create-portal-session',
      webhook: 'POST /api/webhook/stripe'
    }
  });
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Stripe Micro API running on port ${PORT}`);
  console.log(`📍 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
});