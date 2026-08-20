const { body } = require('express-validator');

exports.create = [
  body('name').notEmpty().withMessage('Project name is required').trim(),
  body('manager').isMongoId().withMessage('Invalid project manager user ID'),
  body('startDate').isISO8601().withMessage('Start date must be a valid ISO8601 date'),
  body('endDate').isISO8601().withMessage('End date must be a valid ISO8601 date'),
];

exports.update = [
  body('name').optional().notEmpty().withMessage('Project name cannot be empty').trim(),
  body('manager').optional().isMongoId().withMessage('Invalid project manager user ID'),
  body('startDate').optional().isISO8601().withMessage('Start date must be a valid ISO8601 date'),
  body('endDate').optional().isISO8601().withMessage('End date must be a valid ISO8601 date'),
];
