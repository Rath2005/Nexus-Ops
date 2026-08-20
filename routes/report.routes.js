const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { hrAccess, financeAccess } = require('../middleware/role.middleware');
const { reportLimiter } = require('../middleware/rateLimiter.middleware');
const reportController = require('../controllers/report.controller');

router.use(protect);

// ── PDF and Excel Exports ──────────────────────────────────────────────────
router.get('/monthly', reportLimiter, reportController.generateMonthlyReport);
router.get('/project/:id', reportLimiter, reportController.generateProjectReport);
router.get('/employee/export', reportLimiter, hrAccess, reportController.generateEmployeeRosterReport);
router.get('/employee/:id', reportLimiter, hrAccess, reportController.generateEmployeeReport);
router.get('/finance', reportLimiter, financeAccess, reportController.generateFinanceReport);

module.exports = router;
