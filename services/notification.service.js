/**
 * @file notification.service.js
 * @description Central notifications dispatcher supporting database persistence and Socket.IO pushes.
 */

const Notification = require('../models/Notification');
const { emitToUser } = require('../config/socket');
const logger = require('../utils/logger');

/**
 * Create and send a notification to a specific user.
 * @param {object} params
 * @param {string} params.companyId - Scoped tenant company ID.
 * @param {string} params.recipientId - ID of user receiving the notification.
 * @param {string} [params.senderId=null] - ID of user triggering the notification (null for system).
 * @param {string} params.type - Enum notification type from config/constants.js.
 * @param {string} params.title - Main header text.
 * @param {string} params.message - Body text context.
 * @param {string} [params.link=''] - View/URL path to navigate to in client.
 * @param {string} [params.onModel] - Reference model name for polymorphic links.
 * @param {string} [params.reference] - ObjectId of reference entity.
 * @param {'low'|'medium'|'high'|'urgent'} [params.priority='medium'] - Importance scale.
 * @returns {Promise<object|null>} The created Notification document, or null if failed.
 */
const createNotification = async ({
  companyId,
  recipientId,
  senderId = null,
  type,
  title,
  message,
  link = '',
  onModel,
  reference,
  priority = 'medium',
}) => {
  try {
    // Create in database
    const notification = await Notification.create({
      company: companyId,
      recipient: recipientId,
      sender: senderId,
      type,
      title,
      message,
      link,
      onModel,
      reference,
      priority,
    });

    // Populate sender details for the socket emit payload
    const populated = await notification.populate('sender', 'firstName lastName avatar');

    // Emit live socket event to user room
    emitToUser(recipientId, 'notification:new', populated);

    return populated;
  } catch (error) {
    logger.error(`❌ Failed to create/emit notification: ${error.message}`);
    return null;
  }
};

module.exports = {
  createNotification,
};
