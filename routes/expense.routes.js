const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { financeAccess } = require('../middleware/role.middleware');
const { uploadReceipts, handleUploadError } = require('../middleware/upload.middleware');
const expenseController = require('../controllers/expense.controller');

router.use(protect);

router.route('/')
  .get(expenseController.getAllExpenses)
  .post(uploadReceipts, handleUploadError, expenseController.createExpense);

router.route('/:id')
  .get(expenseController.getExpense)
  .put(expenseController.updateExpense)
  .delete(expenseController.deleteExpense);

router.put('/:id/approve', financeAccess, expenseController.approveExpense);
router.put('/:id/reject', financeAccess, expenseController.rejectExpense);

module.exports = router;
