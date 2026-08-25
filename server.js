/**
 * @file server.js
 * @description OpsPilot application entry point.
 *
 * Boot sequence:
 *  1. Load environment variables
 *  2. Connect to MongoDB
 *  3. Configure third-party services (Cloudinary, Email)
 *  4. Initialize Express application with all middleware
 *  5. Mount all API and view routes
 *  6. Register error handlers
 *  7. Start HTTP server + Socket.IO
 *  8. Seed super admin (first run only)
 */

'use strict';

// ── 1. Environment ──────────────────────────────────────────────────────────
require('dotenv').config();

// ── Core Imports ────────────────────────────────────────────────────────────
const http = require('http');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const methodOverride = require('method-override');

// ── App Imports ─────────────────────────────────────────────────────────────
const connectDB = require('./config/db');
const { configureCloudinary } = require('./config/cloudinary');
const { createTransporter } = require('./config/nodemailer');
const { initSocket } = require('./config/socket');
const logger = require('./utils/logger');
const expressLayouts = require('express-ejs-layouts');
const { apiLimiter } = require('./middleware/rateLimiter.middleware');
const { errorHandler, notFound } = require('./middleware/error.middleware');

// ── Route Imports ───────────────────────────────────────────────────────────
const routes = require('./routes/index');
const pageRoutes = require('./routes/pages.routes');
const urlNormalize = require('./middleware/urlNormalize.middleware');

// ── Initialize Express App ──────────────────────────────────────────────────
const app = express();

// ── 2. Connect to MongoDB ────────────────────────────────────────────────────
connectDB();

// ── 3. Third-party Services ──────────────────────────────────────────────────
configureCloudinary();
createTransporter(); // Non-blocking email warmup

// ── 4. Security Middleware ────────────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          'cdn.jsdelivr.net',
          'cdnjs.cloudflare.com',
          'fonts.googleapis.com',
          'unpkg.com',
        ],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'cdn.jsdelivr.net',
          'cdnjs.cloudflare.com',
          'fonts.googleapis.com',
          'fonts.gstatic.com',
        ],
        fontSrc: ["'self'", 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'],
        imgSrc: ["'self'", 'data:', 'res.cloudinary.com', 'blob:', 'api.dicebear.com', '*.dicebear.com'],
        connectSrc: ["'self'", 'ws:', 'wss:', 'res.cloudinary.com', 'api.cloudinary.com'],
        mediaSrc: ["'self'", 'blob:', 'data:'],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

// CORS configuration
// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        'http://localhost:5000',
        'http://127.0.0.1:5000',
        process.env.CLIENT_URL,
      ].filter(Boolean);

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: Origin '${origin}' not allowed`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  })
);

// ── 5. Body Parsing & Utilities ───────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(compression()); // Gzip compression for responses
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(methodOverride('_method')); // Support PUT/DELETE from HTML forms

// ── 6. Logging ────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  // Production: log to Winston stream
  app.use(
    morgan('combined', {
      stream: { write: (msg) => logger.info(msg.trim()) },
      skip: (req) => req.url === '/health', // Skip health check spam
    })
  );
}

// ── 7. View Engine (EJS + Layouts) ────────────────────────────────────────────────────
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layouts/main'); // Default layout
app.use(expressLayouts);
app.set('layout extractScripts', false);
app.set('layout extractStyles', false);

// ── URL Normalization & Pretty URLs ──────────────────────────────────────────
app.use(urlNormalize);

// ── 8. Static Files ───────────────────────────────────────────────────────────
const staticMaxAge = process.env.NODE_ENV === 'production' ? '1d' : 0;
app.use(express.static(path.join(__dirname, 'public'), { maxAge: staticMaxAge }));

// ── 9. Global Rate Limiter ────────────────────────────────────────────────────
app.use('/api', apiLimiter);

// ── 10. Health Check ──────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    app: 'OpsPilot',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    uptime: Math.floor(process.uptime()),
  });
});

// ── 11. API Routes ────────────────────────────────────────────────────────────
app.use('/api', routes);

// ── 12. Page / View Routes ────────────────────────────────────────────────────
app.use('/', pageRoutes);

// ── 13. Error Handlers ────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

// ── 14. HTTP Server + Socket.IO ────────────────────────────────────────────────
const httpServer = http.createServer(app);
initSocket(httpServer);

// ── 15. Start Server ──────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

httpServer.listen(PORT, HOST, async () => {
  logger.info('');
  logger.info('╔════════════════════════════════════════════╗');
  logger.info('║        OpsPilot – Command Center          ║');
  logger.info('╠════════════════════════════════════════════╣');
  logger.info(`║  🚀 Server:  http://${HOST}:${PORT}           ║`);
  logger.info(`║  🌍 Env:     ${process.env.NODE_ENV}                  ║`);
  logger.info(`║  ⏰ Time:    ${new Date().toLocaleString()}  ║`);
  logger.info('╚════════════════════════════════════════════╝');
  logger.info('');

  // Seed super admin on first run
  if (process.env.NODE_ENV !== 'test') {
    const { seedSuperAdmin } = require('./utils/seeder');
    await seedSuperAdmin();
  }
});

// ── 16. Graceful Shutdown ─────────────────────────────────────────────────────
const gracefulShutdown = (signal) => {
  logger.info(`\n⚠️  Received ${signal}. Shutting down gracefully...`);
  httpServer.close(() => {
    logger.info('✅ HTTP server closed.');
    const mongoose = require('mongoose');
    mongoose.connection.close()
      .then(() => {
        logger.info('✅ MongoDB connection closed.');
        process.exit(0);
      })
      .catch((err) => {
        logger.error(`❌ Error closing MongoDB connection: ${err.message}`);
        process.exit(1);
      });
  });
  // Force shutdown after 10 seconds if stuck
  setTimeout(() => process.exit(1), 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error(`❌ Unhandled Rejection: ${reason}`);
  gracefulShutdown('unhandledRejection');
});
process.on('uncaughtException', (err) => {
  logger.error(`❌ Uncaught Exception: ${err.message}`);
  gracefulShutdown('uncaughtException');
});

module.exports = app; // Export for testing

// Trigger restart comment
