/**
 * @file asyncHandler.js
 * @description Async route handler wrapper.
 * Eliminates the need for try/catch in every async controller function.
 * Any thrown error is forwarded to the Express error middleware.
 *
 * @param {Function} fn - Async route handler function.
 * @returns {Function} Wrapped handler that catches rejected promises.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
