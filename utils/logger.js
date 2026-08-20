/**
 * @file logger.js
 * @description Winston logger configuration.
 * Outputs structured JSON logs to file and colorized logs to console.
 */

const winston = require('winston');
const path = require('path');

// ── Log Format ─────────────────────────────────────────────────────────────
const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const consoleFormat = printf(({ level, message, timestamp, stack }) => {
  return `${timestamp} [${level}]: ${stack || message}`;
});

// ── Transports ─────────────────────────────────────────────────────────────
const transports = [
  // Console transport (development)
  new winston.transports.Console({
    level: process.env.NODE_ENV === 'production' ? 'error' : 'debug',
    format: combine(
      colorize({ all: true }),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      errors({ stack: true }),
      consoleFormat
    ),
  }),
];

// Add file transports in production
if (process.env.NODE_ENV === 'production') {
  transports.push(
    new winston.transports.File({
      filename: path.join('logs', 'error.log'),
      level: 'error',
      format: combine(timestamp(), errors({ stack: true }), json()),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: path.join('logs', 'combined.log'),
      format: combine(timestamp(), errors({ stack: true }), json()),
      maxsize: 10 * 1024 * 1024,
      maxFiles: 10,
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  defaultMeta: { service: 'opspilot' },
  transports,
  exitOnError: false,
});

module.exports = logger;
