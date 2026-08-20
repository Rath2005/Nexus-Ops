/**
 * @file dm.controller.js
 * @description Controller handling 1-on-1 private direct messages.
 */

'use strict';

const DMConversation = require('../models/DMConversation');
const DirectMessage  = require('../models/DirectMessage');
const User           = require('../models/User');
const asyncHandler   = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { emitToUser }  = require('../config/socket');

/**
 * GET /api/dm/conversations
 * Fetch all conversations for the logged-in user.
 */
exports.getConversations = asyncHandler(async (req, res) => {
  const userId = req.userId;
  const companyScope = req.companyId;

  // Conversations where user is a participant
  const convs = await DMConversation.find({
    participants: userId,
    // Scope to company unless super admin
    ...(companyScope ? { company: companyScope } : {})
  })
    .populate('participants', 'firstName lastName fullName email avatar role')
    .populate({
      path: 'lastMessage',
      populate: { path: 'sender', select: 'fullName' }
    })
    .sort({ lastActivity: -1 })
    .lean();

  // For each conversation, tag the "other" participant details
  const formatted = convs.map(c => {
    const other = c.participants.find(p => p._id.toString() !== userId);
    return {
      ...c,
      otherParticipant: other || null,
      unreadCount: c.unreadCounts?.[userId] || 0
    };
  });

  sendSuccess(res, formatted, 'Conversations fetched');
});

/**
 * POST /api/dm/conversations
 * Find or create a 1-on-1 conversation thread.
 */
exports.getOrCreateConversation = asyncHandler(async (req, res) => {
  const { recipientId } = req.body;
  const userId = req.userId;

  if (!recipientId) {
    return res.status(400).json({ success: false, message: 'Recipient ID is required' });
  }

  // Ensure recipient exists
  const recipient = await User.findById(recipientId);
  if (!recipient) {
    return res.status(404).json({ success: false, message: 'Recipient not found' });
  }

  // Find existing conversation between the two users
  let conv = await DMConversation.findOne({
    participants: { $all: [userId, recipientId] }
  });

  if (!conv) {
    conv = await DMConversation.create({
      participants: [userId, recipientId],
      company: req.companyId || null,
      unreadCounts: {
        [userId]: 0,
        [recipientId]: 0
      }
    });
  }

  // Populate info
  await conv.populate('participants', 'firstName lastName fullName email avatar role');

  const other = conv.participants.find(p => p._id.toString() !== userId);

  sendSuccess(res, {
    ...conv.toObject(),
    otherParticipant: other || null,
    unreadCount: conv.unreadCounts?.[userId] || 0
  }, 'Conversation retrieved');
});

/**
 * GET /api/dm/conversations/:id/messages
 * Get messages in a specific DM conversation.
 */
exports.getMessages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.userId;

  const conv = await DMConversation.findById(id);
  if (!conv || !conv.participants.map(p => p.toString()).includes(userId)) {
    return res.status(403).json({ success: false, message: 'Access denied to this conversation' });
  }

  // Fetch last 50 messages
  const messages = await DirectMessage.find({ conversation: id })
    .populate('sender', 'fullName avatar email')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  // Mark all unread messages for this user in this conversation as read
  await DirectMessage.updateMany(
    { conversation: id, sender: { $ne: userId }, readAt: null },
    { $set: { readAt: new Date() } }
  );

  // Clear unread count for current user
  if (conv.unreadCounts && conv.unreadCounts.get(userId) > 0) {
    conv.unreadCounts.set(userId, 0);
    await conv.save();
  }

  sendSuccess(res, messages.reverse(), 'DM messages fetched');
});

/**
 * POST /api/dm/conversations/:id/messages
 * Send a message inside a direct message thread.
 */
exports.sendMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { message, fileUrl, fileName, fileType, fileSize } = req.body;
  const userId = req.userId;

  if ((!message || !message.trim()) && !fileUrl) {
    return res.status(400).json({ success: false, message: 'Message or file is required' });
  }

  const conv = await DMConversation.findById(id);
  if (!conv || !conv.participants.map(p => p.toString()).includes(userId)) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  // Create message
  const msg = await DirectMessage.create({
    conversation: id,
    sender: userId,
    message: (message || '').trim(),
    fileUrl: fileUrl || null,
    fileName: fileName || null,
    fileType: fileType || null,
    fileSize: fileSize || null,
  });

  await msg.populate('sender', 'fullName avatar email');

  // Update conversation last activity
  conv.lastMessage = msg._id;
  conv.lastActivity = new Date();

  // Increment unread count for the other participant(s)
  conv.participants.forEach(p => {
    const pid = p.toString();
    if (pid !== userId) {
      const current = conv.unreadCounts.get(pid) || 0;
      conv.unreadCounts.set(pid, current + 1);
    }
  });

  await conv.save();

  // Broadcast socket events to both participants
  conv.participants.forEach(p => {
    emitToUser(p.toString(), 'dm:message', { conversationId: id, message: msg });
  });

  sendSuccess(res, msg, 'Message sent');
});

/**
 * Toggle emoji reaction on a DM
 */
exports.toggleReaction = asyncHandler(async (req, res) => {
  const { id } = req.params; // Message ID
  const { emoji } = req.body;
  const userId = req.userId;

  if (!emoji) return res.status(400).json({ success: false, message: 'Emoji is required' });

  const msg = await DirectMessage.findById(id);
  if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });

  const conv = await DMConversation.findById(msg.conversation);
  if (!conv || !conv.participants.map(p => p.toString()).includes(userId)) {
    return res.status(403).json({ success: false, message: 'Access denied' });
  }

  let reactionGroup = msg.reactions.find(r => r.emoji === emoji);

  if (reactionGroup) {
    const idx = reactionGroup.users.findIndex(u => u.toString() === userId);
    if (idx >= 0) {
      reactionGroup.users.splice(idx, 1);
      if (reactionGroup.users.length === 0) {
        msg.reactions = msg.reactions.filter(r => r.emoji !== emoji);
      }
    } else {
      reactionGroup.users.push(userId);
    }
  } else {
    msg.reactions.push({ emoji, users: [userId] });
  }

  await msg.save();
  await msg.populate('reactions.users', 'fullName avatar');

  // Broadcast updated reactions
  conv.participants.forEach(p => {
    emitToUser(p.toString(), 'dm:reaction-update', { messageId: msg._id, conversationId: conv._id, reactions: msg.reactions });
  });

  sendSuccess(res, { reactions: msg.reactions }, 'Reaction updated');
});
