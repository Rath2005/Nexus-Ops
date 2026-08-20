const { body } = require('express-validator');

exports.createInvoice = [
  body('invoiceNumber').notEmpty().withMessage('Invoice number is required').trim(),
  body('client.name').notEmpty().withMessage('Client name is required').trim(),
  body('dueDate').isISO8601().withMessage('Due date must be a valid ISO8601 date'),
  body('lineItems').isArray({ min: 1 }).withMessage('At least one line item is required'),
];
