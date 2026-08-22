/**
 * @file index.js
 * @description Route aggregator — mounts all module route groups under /api/v1.
 */

const express = require('express');
const router = express.Router();

// ── Auth ───────────────────────────────────────────────────────────────────
router.use('/auth', require('./auth.routes'));

// ── Dashboard ─────────────────────────────────────────────────────────────
router.use('/dashboard', require('./dashboard.routes'));

// ── Company & Organization ────────────────────────────────────────────────
router.use('/companies', require('./company.routes'));

// ── Employee Management ────────────────────────────────────────────────────
router.use('/employees', require('./employee.routes'));
router.use('/attendance', require('./attendance.routes'));
router.use('/leaves', require('./leave.routes'));

// ── Project Management ────────────────────────────────────────────────────
router.use('/projects', require('./project.routes'));
router.use('/tasks', require('./task.routes'));

// ── Finance ───────────────────────────────────────────────────────────────
router.use('/finance', require('./finance.routes'));
router.use('/invoices', require('./invoice.routes'));
router.use('/expenses', require('./expense.routes'));

// ── HR Module ─────────────────────────────────────────────────────────────
router.use('/hr', require('./hr.routes'));

// ── Asset Management ──────────────────────────────────────────────────────
router.use('/assets', require('./asset.routes'));

// ── Inventory ─────────────────────────────────────────────────────────────
router.use('/inventory', require('./inventory.routes'));

// ── Reports ───────────────────────────────────────────────────────────────
router.use('/reports', require('./report.routes'));

// ── Notifications ─────────────────────────────────────────────────────────
router.use('/notifications', require('./notification.routes'));

// ── Calendar ─────────────────────────────────────────────────────────────
router.use('/calendar', require('./calendar.routes'));

// ── Search ────────────────────────────────────────────────────────────────
router.use('/search', require('./search.routes'));

// ── Settings ─────────────────────────────────────────────────────────────
router.use('/settings', require('./setting.routes'));

// ── AI ────────────────────────────────────────────────────────────────────
router.use('/ai', require('./ai.routes'));

// ── Teams & Workspaces ───────────────────────────────────────────────────
router.use('/teams', require('./teamRoutes'));
router.use('/invitations', require('./invitationRoutes'));

// ── Team Chat ─────────────────────────────────────────────────────────────
router.use('/chat', require('./chat.routes'));

// ── Security & Customizations ─────────────────────────────────────────────
router.use('/audit-logs', require('./auditLog.routes'));
router.use('/permissions', require('./permission.routes'));

// ── Direct Messages ───────────────────────────────────────────────────────
router.use('/dm', require('./dm.routes'));

module.exports = router;
