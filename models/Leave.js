/**
 * @file Leave.js
 * @description Leave request model.
 * Manages employee leave applications, approvals, and balance deductions.
 */

const mongoose = require('mongoose');
const { LEAVE_TYPES, LEAVE_STATUS } = require('../config/constants');

const LeaveSchema = new mongoose.Schema(
  {
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    // ── Leave Details ──────────────────────────────────────────────────────
    type: {
      type: String,
      enum: Object.values(LEAVE_TYPES),
      required: [true, 'Leave type is required'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    totalDays: {
      type: Number,
      required: true,
      min: 0.5,
    },
    isHalfDay: {
      type: Boolean,
      default: false,
    },
    halfDayPeriod: {
      type: String,
      enum: ['morning', 'afternoon'],
    },
    reason: {
      type: String,
      required: [true, 'Leave reason is required'],
      maxlength: [1000, 'Reason cannot exceed 1000 characters'],
    },

    // ── Supporting Documents ───────────────────────────────────────────────
    attachments: [
      {
        url: { type: String },
        publicId: { type: String },
        name: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Workflow ───────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(LEAVE_STATUS),
      default: LEAVE_STATUS.PENDING,
    },
    appliedOn: {
      type: Date,
      default: Date.now,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedOn: {
      type: Date,
    },
    reviewNotes: {
      type: String,
      maxlength: [500, 'Review notes cannot exceed 500 characters'],
    },

    // ── Emergency Contact During Leave ─────────────────────────────────────
    emergencyContact: {
      name: { type: String },
      phone: { type: String },
    },
  },
  { timestamps: true }
);

// ── Pre-save: Prevent end date before start date ───────────────────────────
LeaveSchema.pre('save', function (next) {
  if (this.endDate < this.startDate) {
    return next(new Error('End date cannot be before start date'));
  }
  next();
});

// ── Indexes ────────────────────────────────────────────────────────────────
LeaveSchema.index({ company: 1, status: 1 });
LeaveSchema.index({ employee: 1, startDate: -1 });
LeaveSchema.index({ company: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Leave', LeaveSchema);
