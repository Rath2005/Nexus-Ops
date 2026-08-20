/**
 * @file error.middleware.js
 * @description Global error handling middleware.
 * Catches all errors passed via next(err) and returns a standardized response.
 * Must be the LAST middleware registered in server.js.
 */

const logger = require('../utils/logger');
const { sendError } = require('../utils/apiResponse');

/**
 * Handle Mongoose validation errors.
 * @param {Error} err - Mongoose ValidationError.
 * @returns {object} Formatted error.
 */
const handleValidationError = (err) => {
  const errors = Object.values(err.errors).map((e) => ({
    field: e.path,
    message: e.message,
  }));
  return { message: 'Validation failed', statusCode: 422, errors, code: 'VALIDATION_ERROR' };
};

/**
 * Handle Mongoose duplicate key (11000) errors.
 * @param {Error} err - MongoDB duplicate key error.
 * @returns {object} Formatted error.
 */
const handleDuplicateKeyError = (err) => {
  const field = Object.keys(err.keyValue || {})[0] || 'field';
  const value = err.keyValue?.[field];
  const message = `Duplicate value: '${value}' already exists for ${field}.`;
  return { message, statusCode: 409, code: 'DUPLICATE_KEY' };
};

/**
 * Handle Mongoose CastError (invalid ObjectId etc.).
 * @param {Error} err - Mongoose CastError.
 * @returns {object} Formatted error.
 */
const handleCastError = (err) => {
  const message = `Invalid value '${err.value}' for field '${err.path}'`;
  return { message, statusCode: 400, code: 'INVALID_ID' };
};

/**
 * Handle JWT errors.
 * @param {Error} err - JWT error.
 * @returns {object} Formatted error.
 */
const handleJWTError = (err) => {
  if (err.name === 'TokenExpiredError') {
    return { message: 'Session expired. Please login again.', statusCode: 401, code: 'TOKEN_EXPIRED' };
  }
  return { message: 'Invalid authentication token.', statusCode: 401, code: 'INVALID_TOKEN' };
};

/**
 * Global error handler middleware.
 * @param {Error} err - Error object.
 * @param {import('express').Request} req - Request.
 * @param {import('express').Response} res - Response.
 * @param {import('express').NextFunction} next - Next function.
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  let error = {
    message: err.message || 'Internal Server Error',
    statusCode: err.statusCode || 500,
    code: err.code || 'SERVER_ERROR',
    errors: null,
  };

  // Log error (only full stack in dev)
  if (process.env.NODE_ENV === 'development') {
    logger.error(`❌ ${req.method} ${req.originalUrl} - ${err.stack}`);
  } else {
    logger.error(`❌ ${req.method} ${req.originalUrl} - ${err.message}`);
  }

  // Transform known error types
  if (err.name === 'ValidationError') Object.assign(error, handleValidationError(err));
  if (err.code === 11000) Object.assign(error, handleDuplicateKeyError(err));
  if (err.name === 'CastError') Object.assign(error, handleCastError(err));
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    Object.assign(error, handleJWTError(err));
  }

  // Never expose stack traces in production
  if (process.env.NODE_ENV === 'production' && error.statusCode === 500) {
    error.message = 'An unexpected error occurred. Please try again.';
  }

  return sendError(res, error);
};

/**
 * 404 Not Found handler — for unknown routes.
 */
const notFound = (req, res, next) => {
  const err = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  err.statusCode = 404;
  err.code = 'ROUTE_NOT_FOUND';
  next(err);
};

module.exports = { errorHandler, notFound };
