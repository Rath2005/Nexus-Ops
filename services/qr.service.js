/**
 * @file qr.service.js
 * @description QR code generation service using the 'qrcode' library.
 */

const QRCode = require('qrcode');
const logger = require('../utils/logger');

/**
 * Generate a Base64-encoded Data URL of a QR code representing the text.
 * @param {string} text - Content to encode into the QR code.
 * @returns {Promise<string>} Base64 data URL.
 */
const generateQR = async (text) => {
  try {
    const dataUrl = await QRCode.toDataURL(text, {
      errorCorrectionLevel: 'H', // High error correction level for physical ID printing
      margin: 1,
      color: {
        dark: '#1e1b4b',  // Premium deep indigo color for QR blocks
        light: '#ffffff', // White background
      },
    });
    return dataUrl;
  } catch (error) {
    logger.error(`QR Code generation failed: ${error.message}`);
    throw new Error('QR Code generation failed');
  }
};

module.exports = {
  generateQR,
};
