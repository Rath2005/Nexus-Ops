/**
 * @file fileHelper.js
 * @description File type validation, size checking, and path utilities.
 */

const path = require('path');

// ── Allowed MIME Types by Category ────────────────────────────────────────
const ALLOWED_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  document: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'text/csv',
  ],
  all: [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain', 'text/csv',
  ],
};

// ── Max file sizes (bytes) ─────────────────────────────────────────────────
const MAX_SIZES = {
  avatar: 2 * 1024 * 1024,     // 2MB
  document: 10 * 1024 * 1024,  // 10MB
  image: 5 * 1024 * 1024,      // 5MB
  default: 10 * 1024 * 1024,   // 10MB
};

/**
 * Validate file MIME type against an allowed category.
 * @param {string} mimeType - The file's MIME type.
 * @param {'image'|'document'|'all'} category - Allowed category.
 * @returns {boolean}
 */
const isAllowedType = (mimeType, category = 'all') => {
  return (ALLOWED_TYPES[category] || ALLOWED_TYPES.all).includes(mimeType);
};

/**
 * Validate file size against a category limit.
 * @param {number} size - File size in bytes.
 * @param {'avatar'|'document'|'image'|'default'} category - Size category.
 * @returns {boolean}
 */
const isAllowedSize = (size, category = 'default') => {
  return size <= (MAX_SIZES[category] || MAX_SIZES.default);
};

/**
 * Format file size in human-readable form.
 * @param {number} bytes - File size in bytes.
 * @returns {string} e.g. "2.3 MB"
 */
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

/**
 * Get the file extension from a filename.
 * @param {string} filename - Original filename.
 * @returns {string} Extension with dot (e.g. ".pdf").
 */
const getExtension = (filename) => {
  return path.extname(filename).toLowerCase();
};

/**
 * Sanitize a filename by removing dangerous characters.
 * @param {string} filename - Original filename.
 * @returns {string} Sanitized filename.
 */
const sanitizeFilename = (filename) => {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');
};

/**
 * Generate a unique filename with timestamp.
 * @param {string} originalName - Original filename.
 * @returns {string} Unique filename.
 */
const generateUniqueFilename = (originalName) => {
  const ext = getExtension(originalName);
  const base = path.basename(originalName, ext);
  const sanitized = sanitizeFilename(base);
  return `${sanitized}_${Date.now()}${ext}`;
};

module.exports = {
  ALLOWED_TYPES,
  MAX_SIZES,
  isAllowedType,
  isAllowedSize,
  formatFileSize,
  getExtension,
  sanitizeFilename,
  generateUniqueFilename,
};
