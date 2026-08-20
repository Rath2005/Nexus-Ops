const { body } = require('express-validator');

exports.create = [
  body('type').notEmpty().withMessage('Leave type is required'),
  body('startDate').isISO8601().withMessage('Start date must be a valid ISO8601 date'),
  body('endDate').isISO8601().withMessage('End date must be a valid ISO8601 date'),
  body('reason').notEmpty().withMessage('Reason is required').trim(),
];
