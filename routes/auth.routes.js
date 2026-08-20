/**
 * @file auth.routes.js
 * @description Authentication route definitions.
 */

const express = require('express');
const router = express.Router();
const { authLimiter } = require('../middleware/rateLimiter.middleware');
const { protect } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { uploadAvatar, handleUploadError } = require('../middleware/upload.middleware');
const authController = require('../controllers/auth.controller');
const authValidator = require('../validators/auth.validator');

// ── Public Routes ──────────────────────────────────────────────────────────
router.post('/register', authLimiter, authValidator.register, validate, authController.register);
router.post('/login', authLimiter, authValidator.login, validate, authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', authLimiter, authValidator.forgotPassword, validate, authController.forgotPassword);
router.put('/reset-password/:token', authValidator.resetPassword, validate, authController.resetPassword);
router.get('/verify-email/:token', authController.verifyEmail);
router.post('/resend-verification', authLimiter, authController.resendVerification);
router.post('/verify-2fa', authLimiter, authController.verify2FA);

// ── Protected Routes ───────────────────────────────────────────────────────
router.use(protect);

router.post('/logout', authController.logout);
router.get('/me', authController.getMe);
router.put('/update-profile', authValidator.updateProfile, validate, authController.updateProfile);
router.put('/change-password', authValidator.changePassword, validate, authController.changePassword);
router.put('/update-avatar', uploadAvatar, handleUploadError, authController.updateAvatar);
router.put('/preferences', authController.updatePreferences);
router.post('/toggle-2fa', authController.toggle2FA);

module.exports = router;
