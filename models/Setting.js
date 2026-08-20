/**
 * @file Setting.js
 * @description Application settings model.
 * Stores per-company and per-user configurable settings.
 */

const mongoose = require('mongoose');

const SettingSchema = new mongoose.Schema(
  {
    // ── Scope ──────────────────────────────────────────────────────────────
    // Either company-level OR user-level setting
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    scope: {
      type: String,
      enum: ['company', 'user'],
      required: true,
    },

    // ── Setting Key-Value ──────────────────────────────────────────────────
    key: {
      type: String,
      required: true,
      trim: true,
    },
    value: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    type: {
      type: String,
      enum: ['string', 'number', 'boolean', 'json', 'array'],
      default: 'string',
    },
    description: { type: String },
    isEncrypted: { type: Boolean, default: false },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// ── Unique compound index: one value per key per scope ─────────────────────
SettingSchema.index({ company: 1, scope: 1, key: 1 }, { unique: true, sparse: true });
SettingSchema.index({ user: 1, scope: 1, key: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Setting', SettingSchema);
