const { body } = require('express-validator');

exports.create = [
  body('firstName').notEmpty().withMessage('First name is required').trim(),
  body('lastName').notEmpty().withMessage('Last name is required').trim(),
  body('email').isEmail().withMessage('Please provide a valid email address').normalizeEmail(),
  body('designation').notEmpty().withMessage('Designation is required').trim(),
  body('joiningDate').isISO8601().withMessage('Joining date must be a valid ISO8601 date'),
  body('employmentType').optional().isIn(['full_time', 'part_time', 'contract', 'intern', 'freelance']).withMessage('Invalid employment type'),
];

exports.update = [
  body('designation').optional().notEmpty().withMessage('Designation cannot be empty').trim(),
];
