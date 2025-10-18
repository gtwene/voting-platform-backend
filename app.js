const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config/env');
// const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

// Initialize express app
const app = express();

// CORS configuration
const corsOptions = {
  origin: config.frontendUrl,
  credentials: true,
  optionsSuccessStatus: 200,
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, config.uploadPath)));

// Health check route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'NFA Voting Platform API is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
const routes = require('./routes');

app.use('/api', routes);

// 404 Handler
app.use(notFoundHandler);

// Global Error Handler
app.use(errorHandler);

module.exports = app;