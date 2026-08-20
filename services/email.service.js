/**
 * @file email.service.js
 * @description Email dispatch engine utilizing Nodemailer and EJS templates.
 */

const ejs = require('ejs');
const path = require('path');
const { getTransporter } = require('../config/nodemailer');
const logger = require('../utils/logger');

/**
 * Send an email with compiled HTML from an EJS template.
 * @param {object} options
 * @param {string} options.to - Recipient email.
 * @param {string} options.subject - Email subject line.
 * @param {string} options.templateName - Template file name under views/emails/.
 * @param {object} options.context - Context variables for EJS compilation.
 * @returns {Promise<boolean>} Resolves to true if sent successfully.
 */
const sendEmail = async ({ to, subject, templateName, context }) => {
  try {
    const transporter = await getTransporter();

    // Default templates directory: views/emails/
    const templatePath = path.join(__dirname, '../views/emails', `${templateName}.ejs`);

    // Render EJS HTML
    let html = '';
    try {
      html = await ejs.renderFile(templatePath, context || {});
    } catch (err) {
      logger.warn(`EJS render file failed: ${err.message}. Falling back to clean text compilation.`);
      html = `<p>${context?.message || subject}</p>`;
    }

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'OpsPilot <noreply@opspilot.com>',
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`📧 Email sent successfully to ${to}. MessageId: ${info.messageId}`);
    return true;
  } catch (error) {
    logger.error(`❌ Failed to send email to ${to}: ${error.message}`);
    return false;
  }
};

/**
 * Send an email verification link to a user.
 * @param {string} email - Recipient email.
 * @param {string} name - Recipient name.
 * @param {string} token - Verification token.
 */
const sendVerificationEmail = async (email, name, token) => {
  const verifyUrl = `${process.env.APP_URL}/api/v1/auth/verify-email/${token}`;
  return sendEmail({
    to: email,
    subject: 'Verify your OpsPilot Account',
    templateName: 'verify-email',
    context: {
      name,
      verifyUrl,
      appName: process.env.APP_NAME || 'OpsPilot',
    },
  });
};

/**
 * Send password reset link to a user.
 * @param {string} email - Recipient email.
 * @param {string} name - Recipient name.
 * @param {string} token - Reset token.
 */
const sendResetPasswordEmail = async (email, name, token) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${token}`;
  return sendEmail({
    to: email,
    subject: 'Reset your OpsPilot Password',
    templateName: 'reset-password',
    context: {
      name,
      resetUrl,
      appName: process.env.APP_NAME || 'OpsPilot',
    },
  });
};

/**
 * Send 2FA verification OTP code to user.
 * @param {string} email - Recipient email.
 * @param {string} name - Recipient name.
 * @param {string} code - 6-digit OTP code.
 */
const sendTwoFactorOtpEmail = async (email, name, code) => {
  return sendEmail({
    to: email,
    subject: 'Your OpsPilot Two-Factor Auth (2FA) Code',
    templateName: 'two-factor-otp',
    context: {
      name,
      code,
      message: `Your login code is: ${code}. It expires in 10 minutes.`,
      appName: process.env.APP_NAME || 'OpsPilot',
    },
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail,
  sendTwoFactorOtpEmail,
};
