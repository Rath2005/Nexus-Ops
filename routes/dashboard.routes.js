/**
 * @file dashboard.routes.js
 * @description Dashboard KPI and analytics route definitions.
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const dashboardController = require('../controllers/dashboard.controller');

router.use(protect);

router.get('/kpis', dashboardController.getKPIs);
router.get('/charts', dashboardController.getChartData);
router.get('/recent-activity', dashboardController.getRecentActivity);
router.get('/upcoming-deadlines', dashboardController.getUpcomingDeadlines);
router.get('/quick-stats', dashboardController.getQuickStats);

module.exports = router;
