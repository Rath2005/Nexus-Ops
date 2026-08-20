/**
 * @file cloudinary.service.js
 * @description Helper functions for uploading and deleting media on Cloudinary.
 */

const { cloudinary } = require('../config/cloudinary');
const logger = require('../utils/logger');

/**
 * Upload a local file to Cloudinary.
 * @param {string} localFilePath - Path to the local file.
 * @param {string} folder - Target Cloudinary folder name.
 * @returns {Promise<{ url: string, publicId: string }>} Uploaded asset details.
 */
const uploadFile = async (localFilePath, folder) => {
  try {
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder,
      resource_type: 'auto',
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error) {
    logger.error(`Cloudinary upload failed: ${error.message}`);
    throw new Error('File upload failed');
  }
};

/**
 * Delete a file from Cloudinary.
 * @param {string} publicId - The public ID of the Cloudinary asset.
 * @returns {Promise<boolean>} True if deletion succeeded, false otherwise.
 */
const deleteFile = async (publicId) => {
  if (!publicId) return false;
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === 'ok';
  } catch (error) {
    logger.error(`Cloudinary deletion failed: ${error.message}`);
    return false;
  }
};

module.exports = {
  uploadFile,
  deleteFile,
};
