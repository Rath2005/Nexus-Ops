/**
 * @file rateLimiter.middleware.js
 * @description Rate limiting middleware configurations.
 * Uses express-rate-limit to protect against brute-force and DDoS attacks.
 */

const rateLimit = require('express-rate-limit');
const { sendError } = require('../utils/apiResponse');

/**
 * Default rate limiter for all API routes.
 * Allows 100 requests per 15 minutes per IP.
 */
const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return sendError(res, {
      message: 'Too many requests. Please slow down and try again later.',
      statusCode: 429,
      code: 'RATE_LIMITED',
    });
  },
});

/**
 * Strict rate limiter for authentication routes.
 * Allows only 10 attempts per 15 minutes per IP.
 * Protects against brute-force login attacks.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 10,
  skipSuccessfulRequests: true, // Don't count successful logins
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return sendError(res, {
      message: 'Too many authentication attempts. Please wait 15 minutes before trying again.',
      statusCode: 429,
      code: 'AUTH_RATE_LIMITED',
    });
  },
});

/**
 * Lenient rate limiter for read-heavy endpoints (e.g., list, search).
 * Allows 300 requests per 15 minutes.
 */
const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return sendError(res, {
      message: 'Request limit exceeded. Please try again later.',
      statusCode: 429,
      code: 'RATE_LIMITED',
    });
  },
});

/**
 * Strict rate limiter for report generation and exports (resource-intensive).
 * Allows 20 requests per hour.
 */
const reportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    return sendError(res, {
      message: 'Report generation limit reached. Please wait before generating another report.',
      statusCode: 429,
      code: 'REPORT_RATE_LIMITED',
    });
  },
});

module.exports = { apiLimiter, authLimiter, readLimiter, reportLimiter };
