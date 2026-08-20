/**
 * @file Maintenance.js
 * @description Asset maintenance log model.
 * Tracks repair, service, and maintenance activities for company assets.
 */

const mongoose = require('mongoose');

const MaintenanceSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    asset: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Asset',
      required: true,
    },

    // ── Maintenance Details ────────────────────────────────────────────────
    type: {
      type: String,
      enum: ['repair', 'service', 'upgrade', 'inspection', 'cleaning', 'other'],
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Maintenance title is required'],
      trim: true,
    },
    description: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },

    // ── Timeline ───────────────────────────────────────────────────────────
    scheduledDate: { type: Date },
    startDate: { type: Date },
    completedDate: { type: Date },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
    },

    // ── Vendor / Technician ────────────────────────────────────────────────
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },
    technicianName: { type: String, trim: true },
    technicianContact: { type: String, trim: true },

    // ── Cost ───────────────────────────────────────────────────────────────
    estimatedCost: { type: Number, default: 0, min: 0 },
    actualCost: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'USD' },

    // ── Resolution ────────────────────────────────────────────────────────
    resolution: {
      type: String,
      maxlength: [2000, 'Resolution cannot exceed 2000 characters'],
    },
    partsReplaced: [{ type: String, trim: true }],
    nextMaintenanceDate: { type: Date },

    attachments: [
      {
        url: { type: String },
        publicId: { type: String },
        name: { type: String },
      },
    ],

    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

MaintenanceSchema.index({ asset: 1, createdAt: -1 });
MaintenanceSchema.index({ company: 1, status: 1 });

module.exports = mongoose.model('Maintenance', MaintenanceSchema);
