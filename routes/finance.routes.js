const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { financeAccess, adminOnly } = require('../middleware/role.middleware');
const c = require('../controllers/finance.controller');

router.use(protect);
router.use(financeAccess);

router.get('/summary',              c.getSummary);
router.route('/invoices').get(c.getInvoices).post(c.createInvoice);
router.route('/invoices/:id').get(c.getInvoice).put(c.updateInvoice).delete(adminOnly, c.deleteInvoice);
router.patch('/invoices/:id/pay',   c.markInvoicePaid);
router.route('/expenses').get(c.getExpenses).post(c.createExpense);
router.patch('/expenses/:id/approve', c.approveExpense);
router.route('/budgets').get(c.getBudgets).post(c.createBudget);

module.exports = router;
