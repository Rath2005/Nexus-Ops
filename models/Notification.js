/**
 * @file Notification.js
 * @description In-app notification model.
 * Stores real-time and persistent notification records for each user.
 */

const mongoose = require('mongoose');
const { NOTIFICATION_TYPES } = require('../config/constants');

const NotificationSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      index: true,
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null = system generated
    },

    // ── Content ────────────────────────────────────────────────────────────
    type: {
      type: String,
      enum: Object.values(NOTIFICATION_TYPES),
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },

    // ── Deep Link ──────────────────────────────────────────────────────────
    link: {
      type: String, // URL path to navigate to when clicked
      trim: true,
    },
    // Polymorphic reference to the source entity
    onModel: {
      type: String,
      enum: ['Task', 'Project', 'Leave', 'Expense', 'Invoice', 'Asset', 'Recruitment'],
    },
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'onModel',
    },

    // ── Status ─────────────────────────────────────────────────────────────
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },

    // ── Priority ───────────────────────────────────────────────────────────
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },

    // ── Delivery Channels ──────────────────────────────────────────────────
    channels: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
      emailSentAt: { type: Date },
    },

    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  },
  { timestamps: true }
);

// ── Index for fetching unread notifications efficiently ────────────────────
NotificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

module.exports = mongoose.model('Notification', NotificationSchema);
