const mongoose = require('mongoose');

/**
 * @file DMConversation.js
 * @description One-to-one Direct Message conversation thread between two users.
 */

const DMConversationSchema = new mongoose.Schema(
  {
    participants: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    }],
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DirectMessage',
      default: null,
    },
    lastActivity: {
      type: Date,
      default: Date.now,
    },
    // Unread count per user: { userId: count }
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

// Fast lookup: find conversation between two specific users
DMConversationSchema.index({ participants: 1 });
DMConversationSchema.index({ company: 1, lastActivity: -1 });

module.exports = mongoose.model('DMConversation', DMConversationSchema);
