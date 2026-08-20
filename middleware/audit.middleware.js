/**
 * @file audit.middleware.js
 * @description Auto audit logging middleware.
 * Automatically creates AuditLog entries for sensitive write operations.
 */

const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * Create an audit log entry automatically.
 * Attach to routes that need security-level logging.
 * @param {string} eventType - The audit event type.
 * @param {string} description - Human-readable description template.
 * @returns {Function} Express middleware.
 */
const auditLog = (eventType, description) => {
  return async (req, res, next) => {
    // Override res.json to capture the response after it's sent
    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      // Only log if the operation succeeded (2xx)
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          await AuditLog.create({
            company: req.companyId || null,
            user: req.userId || null,
            eventType,
            description: typeof description === 'function' ? description(req) : description,
            severity: 'info',
            ip: req.ip || req.connection?.remoteAddress,
            userAgent: req.headers['user-agent'],
            method: req.method,
            endpoint: req.originalUrl,
            statusCode: res.statusCode,
            metadata: {
              params: req.params,
              query: req.query,
            },
          });
        } catch (err) {
          // Don't crash on audit failure — just log the error
          logger.error(`Audit log failed: ${err.message}`);
        }
      }
      return originalJson(body);
    };

    next();
  };
};

/**
 * Log authentication-related security events.
 * @param {string} eventType - Auth event type.
 * @param {string} severity - 'info' | 'warning' | 'critical'.
 * @returns {Function} Express middleware.
 */
const securityLog = (eventType, severity = 'info') => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = async (body) => {
      try {
        await AuditLog.create({
          company: req.companyId || null,
          user: req.userId || body?.data?.user?._id || null,
          eventType,
          description: `${eventType.replace(/_/g, ' ')} from IP ${req.ip}`,
          severity,
          ip: req.ip || req.connection?.remoteAddress,
          userAgent: req.headers['user-agent'],
          method: req.method,
          endpoint: req.originalUrl,
          statusCode: res.statusCode,
        });
      } catch (err) {
        logger.error(`Security log failed: ${err.message}`);
      }
      return originalJson(body);
    };
    next();
  };
};

module.exports = { auditLog, securityLog };
