/**
 * @file ActivityLog.js
 * @description User activity log model.
 * Tracks what actions users performed in the system for transparency.
 */

const mongoose = require('mongoose');
const { AUDIT_ACTIONS } = require('../config/constants');

const ActivityLogSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },

    // ── Action ─────────────────────────────────────────────────────────────
    action: {
      type: String,
      enum: Object.values(AUDIT_ACTIONS),
      required: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },

    // ── Target Entity ──────────────────────────────────────────────────────
    onModel: {
      type: String,
      enum: [
        'User', 'Company', 'Employee', 'Project', 'Task', 'Invoice',
        'Expense', 'Leave', 'Asset', 'InventoryItem', 'Recruitment',
        'SalaryRecord', 'PurchaseOrder', 'Vendor',
      ],
    },
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'onModel',
    },

    // ── Context ────────────────────────────────────────────────────────────
    metadata: {
      type: Object, // Stores before/after values or additional context
    },
    ip: { type: String },
    userAgent: { type: String },

    // ── Module ─────────────────────────────────────────────────────────────
    module: {
      type: String,
      enum: [
        'auth', 'company', 'employee', 'project', 'task', 'finance',
        'hr', 'asset', 'inventory', 'report', 'settings', 'other',
      ],
    },
  },
  {
    timestamps: true,
    // Capped collection for performance (optional in production)
  }
);

// ── TTL: Auto-delete activity logs after 1 year ────────────────────────────
ActivityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 3600 });
ActivityLogSchema.index({ company: 1, createdAt: -1 });
ActivityLogSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
