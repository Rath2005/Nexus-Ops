/**
 * @file AssetAssignment.js
 * @description Asset assignment history model.
 * Tracks the complete lifecycle of who held an asset and when.
 */

const mongoose = require('mongoose');

const AssetAssignmentSchema = new mongoose.Schema(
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
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },

    // ── Assignment Details ─────────────────────────────────────────────────
    assignedDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    returnDate: {
      type: Date,
      default: null,
    },
    isReturned: {
      type: Boolean,
      default: false,
    },

    // ── Condition Tracking ─────────────────────────────────────────────────
    conditionOnAssign: {
      type: String,
      enum: ['new', 'good', 'fair', 'poor'],
      default: 'good',
    },
    conditionOnReturn: {
      type: String,
      enum: ['good', 'fair', 'poor', 'damaged', 'lost'],
    },

    purpose: {
      type: String,
      maxlength: [500, 'Purpose cannot exceed 500 characters'],
    },
    assignmentNotes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    returnNotes: {
      type: String,
      maxlength: [500, 'Return notes cannot exceed 500 characters'],
    },

    // ── Acknowledgement ────────────────────────────────────────────────────
    acknowledgementSigned: {
      type: Boolean,
      default: false,
    },
    acknowledgementDate: {
      type: Date,
    },

    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    returnReceivedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

AssetAssignmentSchema.index({ asset: 1, assignedDate: -1 });
AssetAssignmentSchema.index({ employee: 1, isReturned: 1 });
AssetAssignmentSchema.index({ company: 1, isReturned: 1 });

module.exports = mongoose.model('AssetAssignment', AssetAssignmentSchema);
