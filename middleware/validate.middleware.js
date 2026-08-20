/**
 * @file validate.middleware.js
 * @description express-validator result checker middleware.
 * Collects validation errors and returns a standardized 422 response.
 * Must be placed AFTER the validation chain in routes.
 */

const { validationResult } = require('express-validator');
const { sendValidationError } = require('../utils/apiResponse');

/**
 * Check the result of express-validator chains.
 * Returns 422 with structured errors if validation fails.
 * Otherwise calls next().
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
      value: err.value,
    }));
    return sendValidationError(res, formattedErrors);
  }

  next();
};

module.exports = validate;
