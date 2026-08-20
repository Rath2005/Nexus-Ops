/**
 * @file upload.middleware.js
 * @description Multer + Cloudinary upload middleware factory with disk-fallback if Cloudinary is not configured.
 */

const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const { cloudinary } = require('../config/cloudinary');
const { sendError } = require('../utils/apiResponse');
const { isAllowedType, isAllowedSize, MAX_SIZES } = require('../utils/fileHelper');
const fs = require('fs');
const path = require('path');

// Determine if Cloudinary is configured with actual credentials
const isCloudinaryConfigured =
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_CLOUD_NAME !== 'your_cloud_name' &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_KEY !== 'your_api_key';

/**
 * Create Storage (Cloudinary or Disk Fallback)
 */
const createStorage = (folder, category) => {
  if (isCloudinaryConfigured) {
    return new CloudinaryStorage({
      cloudinary,
      params: {
        folder,
        allowed_formats: ['jpg', 'jpeg', 'png', 'pdf', 'docx'],
        resource_type: 'auto',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
    });
  } else {
    // Disk fallback storage
    const dir = path.join(__dirname, '../public/uploads', category);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, dir);
      },
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        cb(null, `${category}-${uniqueSuffix}${ext}`);
      },
    });
  }
};

/**
 * Factory: create raw Multer instance
 */
const createUploaderInstance = (category, folder) => {
  const storage = createStorage(folder, category);

  return multer({
    storage,
    limits: { fileSize: MAX_SIZES[category] || MAX_SIZES.default },
    fileFilter: (req, file, cb) => {
      const mimeCategory = category === 'avatar' ? 'image' : category === 'document' ? 'document' : 'all';
      if (!isAllowedType(file.mimetype, mimeCategory)) {
        cb(new Error(`File type '${file.mimetype}' is not allowed for ${category} upload`), false);
        return;
      }
      cb(null, true);
    },
  });
};

// ── Pre-configured uploaders ───────────────────────────────────────────────

/** Upload single avatar/profile photo */
const uploadAvatar = (req, res, next) => {
  const uploader = createUploaderInstance('avatar', 'opspilot/avatars').single('avatar');
  uploader(req, res, (err) => {
    if (err) return next(err);
    if (req.file && !isCloudinaryConfigured) {
      req.file.path = `/uploads/avatar/${req.file.filename}`;
    }
    next();
  });
};

/** Upload single document */
const uploadDocument = (req, res, next) => {
  const uploader = createUploaderInstance('document', 'opspilot/documents').single('document');
  uploader(req, res, (err) => {
    if (err) return next(err);
    if (req.file && !isCloudinaryConfigured) {
      req.file.path = `/uploads/document/${req.file.filename}`;
    }
    next();
  });
};

/** Upload multiple attachments (max 5) */
const uploadAttachments = (req, res, next) => {
  const uploader = createUploaderInstance('all', 'opspilot/attachments').array('attachments', 5);
  uploader(req, res, (err) => {
    if (err) return next(err);
    if (req.files && !isCloudinaryConfigured) {
      req.files.forEach(file => {
        file.path = `/uploads/all/${file.filename}`;
      });
    }
    next();
  });
};

/** Upload single company logo */
const uploadLogo = (req, res, next) => {
  const uploader = createUploaderInstance('image', 'opspilot/logos').single('logo');
  uploader(req, res, (err) => {
    if (err) return next(err);
    if (req.file && !isCloudinaryConfigured) {
      req.file.path = `/uploads/image/${req.file.filename}`;
    }
    next();
  });
};

/** Upload multiple receipt images */
const uploadReceipts = (req, res, next) => {
  const uploader = createUploaderInstance('all', 'opspilot/receipts').array('receipts', 10);
  uploader(req, res, (err) => {
    if (err) return next(err);
    if (req.files && !isCloudinaryConfigured) {
      req.files.forEach(file => {
        file.path = `/uploads/all/${file.filename}`;
      });
    }
    next();
  });
};

/**
 * Error handler middleware for Multer errors.
 */
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, { message: 'File is too large', statusCode: 413, code: 'FILE_TOO_LARGE' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return sendError(res, { message: 'Too many files uploaded', statusCode: 400, code: 'TOO_MANY_FILES' });
    }
    return sendError(res, { message: `Upload error: ${err.message}`, statusCode: 400, code: 'UPLOAD_ERROR' });
  }
  if (err) {
    return sendError(res, { message: err.message, statusCode: 400, code: 'UPLOAD_ERROR' });
  }
  next();
};

module.exports = {
  uploadAvatar,
  uploadDocument,
  uploadAttachments,
  uploadLogo,
  uploadReceipts,
  handleUploadError,
};
