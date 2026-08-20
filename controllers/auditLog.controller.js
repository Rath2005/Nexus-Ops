/**
 * @file auditLog.controller.js
 * @description API controller for querying the security audit log.
 */

'use strict';

const AuditLog   = require('../models/AuditLog');
const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * GET /api/audit-logs
 * Paginated, filtered audit log query.
 */
exports.getAuditLogs = asyncHandler(async (req, res) => {
  const {
    page      = 1,
    limit     = 20,
    severity,
    eventType,
    userId,
    startDate,
    endDate,
  } = req.query;

  const query = {};

  // Super admin sees all; company admin sees only their company
  if (req.companyId) query.company = req.companyId;

  if (severity)  query.severity  = severity;
  if (eventType) query.eventType = eventType;
  if (userId)    query.user      = userId;

  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate)   query.createdAt.$lte = new Date(endDate);
  }

  const skip  = (parseInt(page) - 1) * parseInt(limit);
  const total = await AuditLog.countDocuments(query);

  const logs = await AuditLog.find(query)
    .populate('user', 'fullName email avatar')
    .populate('resolvedBy', 'fullName')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .lean();

  sendSuccess(res, {
    logs,
    pagination: {
      page:       parseInt(page),
      limit:      parseInt(limit),
      total,
      totalPages: Math.ceil(total / parseInt(limit)),
    },
  }, 'Audit logs fetched');
});

/**
 * GET /api/audit-logs/stats
 * Quick severity counts for the dashboard widget.
 */
exports.getAuditStats = asyncHandler(async (req, res) => {
  const companyFilter = req.companyId ? { company: req.companyId } : {};
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [total, critical, warning, recent] = await Promise.all([
    AuditLog.countDocuments(companyFilter),
    AuditLog.countDocuments({ ...companyFilter, severity: 'critical', isResolved: false }),
    AuditLog.countDocuments({ ...companyFilter, severity: 'warning',  isResolved: false }),
    AuditLog.countDocuments({ ...companyFilter, createdAt: { $gte: since24h } }),
  ]);

  sendSuccess(res, { total, critical, warning, recent }, 'Audit stats fetched');
});
