/**
 * @file Attendance.js
 * @description Daily attendance record model.
 * Tracks clock-in, clock-out, hours worked, and status per employee per day.
 */

const mongoose = require('mongoose');
const { ATTENDANCE_STATUS } = require('../config/constants');

const AttendanceSchema = new mongoose.Schema(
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

    // ── Date ───────────────────────────────────────────────────────────────
    date: {
      type: Date,
      required: [true, 'Attendance date is required'],
    },

    // ── Status ─────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(ATTENDANCE_STATUS),
      default: ATTENDANCE_STATUS.PRESENT,
    },

    // ── Clock In/Out ───────────────────────────────────────────────────────
    clockIn: {
      time: { type: Date },
      ip: { type: String },
      location: {
        latitude: { type: Number },
        longitude: { type: Number },
        address: { type: String },
      },
    },
    clockOut: {
      time: { type: Date },
      ip: { type: String },
      location: {
        latitude: { type: Number },
        longitude: { type: Number },
        address: { type: String },
      },
    },

    // ── Hours ──────────────────────────────────────────────────────────────
    totalHours: {
      type: Number,
      default: 0,
    },
    regularHours: {
      type: Number,
      default: 0,
    },
    overtimeHours: {
      type: Number,
      default: 0,
    },
    breakMinutes: {
      type: Number,
      default: 0,
    },

    // ── Flags ──────────────────────────────────────────────────────────────
    isLate: {
      type: Boolean,
      default: false,
    },
    isEarlyExit: {
      type: Boolean,
      default: false,
    },
    isWorkFromHome: {
      type: Boolean,
      default: false,
    },

    // ── Leave Reference ────────────────────────────────────────────────────
    leave: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Leave',
      default: null,
    },

    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

// ── Pre-save: Calculate total hours ───────────────────────────────────────
AttendanceSchema.pre('save', function (next) {
  if (this.clockIn?.time && this.clockOut?.time) {
    const diffMs = new Date(this.clockOut.time) - new Date(this.clockIn.time);
    const diffHours = (diffMs / (1000 * 60 * 60));
    this.totalHours = parseFloat((diffHours - (this.breakMinutes / 60)).toFixed(2));
    this.regularHours = Math.min(this.totalHours, 8);
    this.overtimeHours = Math.max(0, this.totalHours - 8);
  }
  next();
});

// ── Indexes ────────────────────────────────────────────────────────────────
AttendanceSchema.index({ company: 1, date: -1 });
AttendanceSchema.index({ employee: 1, date: -1 });
AttendanceSchema.index({ company: 1, employee: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', AttendanceSchema);
