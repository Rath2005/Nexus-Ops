/**
 * @file apiResponse.js
 * @description Standardized API response wrapper utilities.
 * Ensures all API endpoints return a consistent JSON structure.
 */

/**
 * Send a successful response.
 * @param {import('express').Response} res - Express response object.
 * @param {object} options - Response options.
 * @param {*} options.data - Response payload data.
 * @param {string} [options.message] - Success message.
 * @param {number} [options.statusCode] - HTTP status code (default: 200).
 * @param {object} [options.meta] - Pagination or extra metadata.
 */
const sendSuccess = (res, data = null, message = 'Success', meta = null, statusCode = 200) => {
  // Handle polymorphic options-object style (e.g. from sendCreated)
  if (
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    !data._id &&
    (data.data !== undefined || data.message !== undefined || data.statusCode !== undefined || data.meta !== undefined)
  ) {
    const opts = data;
    data = opts.data !== undefined ? opts.data : null;
    message = opts.message || 'Success';
    statusCode = opts.statusCode || 200;
    meta = opts.meta || null;
  }

  // Ensure statusCode is never null or invalid
  const finalStatusCode = statusCode || 200;

  const response = { success: true, message };
  if (data !== null) response.data = data;
  if (meta !== null) response.meta = meta;
  return res.status(finalStatusCode).json(response);
};

/**
 * Send a created response (201).
 * @param {import('express').Response} res - Express response object.
 * @param {object} options - Response options.
 */
const sendCreated = (res, { data = null, message = 'Created successfully' }) => {
  return sendSuccess(res, { data, message, statusCode: 201 });
};

/**
 * Send an error response.
 * @param {import('express').Response} res - Express response object.
 * @param {object} options - Error options.
 * @param {string} [options.message] - Error message.
 * @param {number} [options.statusCode] - HTTP status code (default: 500).
 * @param {Array} [options.errors] - Validation errors array.
 * @param {string} [options.code] - Application error code.
 */
const sendError = (res, { message = 'Internal Server Error', statusCode = 500, errors = null, code = null }) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  if (code) response.code = code;
  return res.status(statusCode).json(response);
};

/**
 * Send a not found (404) response.
 * @param {import('express').Response} res - Express response object.
 * @param {string} [message] - Custom not-found message.
 */
const sendNotFound = (res, message = 'Resource not found') => {
  return sendError(res, { message, statusCode: 404, code: 'NOT_FOUND' });
};

/**
 * Send an unauthorized (401) response.
 * @param {import('express').Response} res - Express response object.
 * @param {string} [message] - Custom unauthorized message.
 */
const sendUnauthorized = (res, message = 'Unauthorized access') => {
  return sendError(res, { message, statusCode: 401, code: 'UNAUTHORIZED' });
};

/**
 * Send a forbidden (403) response.
 * @param {import('express').Response} res - Express response object.
 * @param {string} [message] - Custom forbidden message.
 */
const sendForbidden = (res, message = 'Access denied') => {
  return sendError(res, { message, statusCode: 403, code: 'FORBIDDEN' });
};

/**
 * Send a validation error (422) response.
 * @param {import('express').Response} res - Express response object.
 * @param {Array} errors - Array of validation error objects.
 */
const sendValidationError = (res, errors) => {
  return sendError(res, {
    message: 'Validation failed',
    statusCode: 422,
    errors,
    code: 'VALIDATION_ERROR',
  });
};

/**
 * Build pagination metadata object.
 * @param {number} page - Current page number.
 * @param {number} limit - Items per page.
 * @param {number} total - Total document count.
 * @returns {object} Pagination metadata.
 */
const paginationMeta = (page, limit, total) => ({
  page: parseInt(page, 10),
  limit: parseInt(limit, 10),
  total,
  pages: Math.ceil(total / limit),
  hasNext: page * limit < total,
  hasPrev: page > 1,
});

module.exports = {
  sendSuccess,
  sendCreated,
  sendError,
  sendNotFound,
  sendUnauthorized,
  sendForbidden,
  sendValidationError,
  paginationMeta,
};
