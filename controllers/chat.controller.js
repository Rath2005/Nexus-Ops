const ChatMessage = require('../models/ChatMessage');
const Project = require('../models/Project');
const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { emitToCompany, emitToRoom } = require('../config/socket');

/**
 * Fetch last 50 chat messages for the current company.
 */
exports.getMessages = asyncHandler(async (req, res) => {
  const companyScope = req.companyId || 'global';
  const projectId = req.query.project || null;

  const filter = { company: companyScope };
  if (projectId) {
    const project = await Project.findOne({
      _id: projectId,
      company: req.companyId,
      roomEnabled: true,
      roomMembers: { $elemMatch: { user: req.userId } },
    }).select('_id');

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this project room.',
      });
    }

    filter.project = project._id;
  } else {
    filter.project = null;
  }

  const messages = await ChatMessage.find(filter)
    .populate('sender', 'fullName avatar email')
    .populate('readBy.user', 'fullName avatar')
    .populate('reactions.users', 'fullName avatar')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  sendSuccess(res, messages.reverse(), 'Messages fetched');
});

/**
 * Post a new chat message and broadcast it.
 */
exports.sendMessage = asyncHandler(async (req, res) => {
  const { message, fileUrl, fileName, fileType, fileSize, projectId } = req.body;

  if ((!message || !message.trim()) && !fileUrl) {
    return res.status(400).json({ success: false, message: 'Message or file is required' });
  }

  const companyScope = req.companyId || 'global';
  let project = null;

  if (projectId) {
    project = await Project.findOne({
      _id: projectId,
      company: req.companyId,
      roomEnabled: true,
      roomMembers: { $elemMatch: { user: req.userId } },
    }).select('_id');

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this project room.',
      });
    }
  }

  const msg = await ChatMessage.create({
    sender: req.userId,
    company: companyScope !== 'global' ? companyScope : undefined,
    project: project?._id || null,
    message: (message || '').trim(),
    fileUrl: fileUrl || null,
    fileName: fileName || null,
    fileType: fileType || null,
    fileSize: fileSize || null,
  });

  await msg.populate('sender', 'fullName avatar email');

  if (project) {
    emitToRoom(`project:${project._id}`, 'chat:message', msg);
  } else {
    emitToCompany(companyScope, 'chat:message', msg);
  }

  sendSuccess(res, msg, 'Message sent');
});

/**
 * Toggle an emoji reaction on a message.
 * POST /api/chat/:id/reactions  { emoji }
 */
exports.toggleReaction = asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  if (!emoji) return res.status(400).json({ success: false, message: 'Emoji is required' });

  const msg = await ChatMessage.findById(req.params.id);
  if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });

  const userId = req.userId;
  let reactionGroup = msg.reactions.find(r => r.emoji === emoji);

  if (reactionGroup) {
    const idx = reactionGroup.users.findIndex(u => u.toString() === userId);
    if (idx >= 0) {
      // Remove reaction
      reactionGroup.users.splice(idx, 1);
      if (reactionGroup.users.length === 0) {
        msg.reactions = msg.reactions.filter(r => r.emoji !== emoji);
      }
    } else {
      // Add user to existing group
      reactionGroup.users.push(userId);
    }
  } else {
    // Create new reaction group
    msg.reactions.push({ emoji, users: [userId] });
  }

  await msg.save();
  await msg.populate('reactions.users', 'fullName avatar');

  const companyScope = req.companyId || 'global';
  if (msg.project) {
    emitToRoom(`project:${msg.project}`, 'chat:reaction-update', {
      messageId: msg._id,
      reactions: msg.reactions
    });
  } else {
    emitToCompany(companyScope, 'chat:reaction-update', {
      messageId: msg._id,
      reactions: msg.reactions
    });
  }

  sendSuccess(res, { reactions: msg.reactions }, 'Reaction updated');
});

/**
 * Mark a message as read by the current user.
 * POST /api/chat/:id/read
 */
exports.markRead = asyncHandler(async (req, res) => {
  const msg = await ChatMessage.findById(req.params.id);
  if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });

  const userId = req.userId;
  const alreadyRead = msg.readBy.some(r => r.user.toString() === userId);

  if (!alreadyRead) {
    msg.readBy.push({ user: userId, readAt: new Date() });
    await msg.save();

    const companyScope = req.companyId || 'global';
    if (msg.project) {
      emitToRoom(`project:${msg.project}`, 'chat:read-receipt', {
        messageId: msg._id,
        userId,
        readAt: new Date()
      });
    } else {
      emitToCompany(companyScope, 'chat:read-receipt', {
        messageId: msg._id,
        userId,
        readAt: new Date()
      });
    }
  }

  sendSuccess(res, { readBy: msg.readBy }, 'Marked as read');
});

/**
 * Upload a document/file for sharing in chat.
 */
exports.uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded or file type is not allowed' });
  }
  sendSuccess(res, {
    url: req.file.path,
    name: req.file.originalname,
    type: req.file.mimetype,
    size: req.file.size,
  }, 'File uploaded successfully');
});
