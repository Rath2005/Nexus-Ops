/**
 * @file nodemailer.js
 * @description Nodemailer transporter configuration.
 * Supports Gmail/SMTP with optional OAuth2 or app password.
 */

const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

let transporter = null;

/**
 * Create and verify the Nodemailer transporter.
 * @returns {Promise<nodemailer.Transporter>}
 */
const createTransporter = async () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: parseInt(process.env.EMAIL_PORT, 10),
    secure: process.env.EMAIL_SECURE === 'true',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  // Verify connection on startup
  try {
    await transporter.verify();
    logger.info('✅ Email transporter connected successfully.');
  } catch (err) {
    logger.warn(`⚠️  Email transporter verification failed: ${err.message}`);
    // Don't crash the server — email is non-critical at startup
  }

  return transporter;
};

/**
 * Get the current transporter instance, creating one if needed.
 * @returns {Promise<nodemailer.Transporter>}
 */
const getTransporter = async () => {
  if (!transporter) {
    return createTransporter();
  }
  return transporter;
};

module.exports = { createTransporter, getTransporter };
