/**
 * @file Event.js
 * @description Calendar event model.
 * Aggregates meetings, deadlines, leaves, and holidays into a unified calendar.
 */

const mongoose = require('mongoose');
const { EVENT_TYPES } = require('../config/constants');

const EventSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Event Details ──────────────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    type: {
      type: String,
      enum: Object.values(EVENT_TYPES),
      required: true,
    },
    color: {
      type: String,
      default: '#6366f1',
    },

    // ── Timing ─────────────────────────────────────────────────────────────
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    isAllDay: {
      type: Boolean,
      default: false,
    },
    timezone: {
      type: String,
      default: 'UTC',
    },

    // ── Location ───────────────────────────────────────────────────────────
    location: { type: String, trim: true },
    meetingLink: { type: String, trim: true },

    // ── Participants ────────────────────────────────────────────────────────
    attendees: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        status: {
          type: String,
          enum: ['pending', 'accepted', 'declined', 'tentative'],
          default: 'pending',
        },
        respondedAt: { type: Date },
      },
    ],

    // ── Recurrence ─────────────────────────────────────────────────────────
    isRecurring: { type: Boolean, default: false },
    recurrence: {
      frequency: { type: String, enum: ['daily', 'weekly', 'monthly', 'yearly'] },
      interval: { type: Number, default: 1 },
      endDate: { type: Date },
      daysOfWeek: [{ type: Number, min: 0, max: 6 }],
    },

    // ── Source Reference ───────────────────────────────────────────────────
    onModel: {
      type: String,
      enum: ['Task', 'Project', 'Leave', 'Interview', 'Holiday'],
    },
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'onModel',
    },

    // ── Reminders ─────────────────────────────────────────────────────────
    reminders: [
      {
        minutesBefore: { type: Number },
        method: { type: String, enum: ['email', 'notification'], default: 'notification' },
      },
    ],

    isPrivate: { type: Boolean, default: false },
    isCancelled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

EventSchema.index({ company: 1, startDate: 1, endDate: 1 });
EventSchema.index({ 'attendees.user': 1, startDate: 1 });

module.exports = mongoose.model('Event', EventSchema);
