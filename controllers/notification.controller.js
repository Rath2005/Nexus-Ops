/**
 * @file notification.controller.js
 * @description Handles in-app notifications — fetch, mark read, delete.
 */

'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const Notification = require('../models/Notification');

/**
 * GET /api/notifications
 */
const getNotifications = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const page  = parseInt(req.query.page)  || 1;
  const query = { recipient: req.userId, company: req.companyId };
  if (req.query.unread === 'true') query.isRead = false;

  const [notifications, total] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Notification.countDocuments(query),
  ]);

  const unreadCount = await Notification.countDocuments({ recipient: req.userId, company: req.companyId, isRead: false });

  sendSuccess(res, notifications, 'Notifications fetched', { total, unreadCount, page, limit });
});

/**
 * PATCH /api/notifications/:id/read
 */
const markAsRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.userId, company: req.companyId },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  if (!notif) return sendError(res, 404, 'Notification not found');
  sendSuccess(res, notif, 'Marked as read');
});

/**
 * PATCH /api/notifications/mark-all-read
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.userId, company: req.companyId, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  sendSuccess(res, null, 'All notifications marked as read');
});

/**
 * DELETE /api/notifications/:id
 */
const deleteNotification = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.userId, company: req.companyId });
  if (!notif) return sendError(res, 404, 'Notification not found');
  sendSuccess(res, null, 'Notification deleted');
});

module.exports = { getNotifications, markAsRead, markAllAsRead, deleteNotification };
