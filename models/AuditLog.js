/**
 * @file AuditLog.js
 * @description Security audit log model.
 * Tracks sensitive security-related actions for compliance and investigation.
 */

const mongoose = require('mongoose');

const AuditLogSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // ── Event ─────────────────────────────────────────────────────────────
    eventType: {
      type: String,
      required: true,
      enum: [
        'login_success', 'login_failure', 'logout', 'password_reset',
        'password_change', 'email_verified', 'token_refresh', 'token_revoked',
        'account_locked', 'account_unlocked', 'role_changed',
        'permission_changed', 'data_export', 'data_import', 'data_delete',
        'api_key_created', 'api_key_deleted', 'suspicious_activity',
      ],
    },
    description: {
      type: String,
      required: true,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
    },

    // ── Request Context ────────────────────────────────────────────────────
    ip: { type: String },
    userAgent: { type: String },
    method: { type: String },
    endpoint: { type: String },
    statusCode: { type: Number },

    // ── Additional Data ────────────────────────────────────────────────────
    metadata: { type: Object },

    // ── Geo ────────────────────────────────────────────────────────────────
    geo: {
      country: { type: String },
      city: { type: String },
    },

    isResolved: { type: Boolean, default: false },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
    resolution: { type: String },
  },
  { timestamps: true }
);

// ── TTL: Keep audit logs for 2 years ──────────────────────────────────────
AuditLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 2 * 365 * 24 * 3600 });
AuditLogSchema.index({ company: 1, eventType: 1, createdAt: -1 });
AuditLogSchema.index({ user: 1, createdAt: -1 });
AuditLogSchema.index({ severity: 1, isResolved: 1 });

module.exports = mongoose.model('AuditLog', AuditLogSchema);
