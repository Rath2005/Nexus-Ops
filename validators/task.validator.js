const { body } = require('express-validator');

exports.create = [
  body('title').notEmpty().withMessage('Task title is required').trim(),
  body('project').isMongoId().withMessage('Invalid project ID'),
];

exports.update = [
  body('title').optional().notEmpty().withMessage('Task title cannot be empty').trim(),
];
