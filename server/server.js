const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { connectDB, getDBMode } = require('./config/db');

// Load environment configuration
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to Database
connectDB();

// Global Middleware
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health Check API
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Probuy API',
    version: '1.0.0',
    dbMode: getDBMode(),
    timestamp: new Date().toISOString(),
  });
});

// Placeholder for router mounts (implemented in Plan 1.2)
try {
  app.use('/api/categories', require('./routes/categoryRoutes'));
  app.use('/api/products', require('./routes/productRoutes'));
  app.use('/api/affiliate', require('./routes/affiliateRoutes'));
} catch (e) {
  // Routes will be registered during Plan 1.2
}

// 404 Handler
app.use((req, res, next) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

// Start Server if not imported by tests
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 Probuy Server running in ${process.env.NODE_ENV || 'development'} on port ${PORT}`);
  });
}

module.exports = app;
