/**
 * @file auth.controller.js
 * @description Authentication controller handling registration, login, token rotations, password resets, and profiles.
 */

const User = require('../models/User');
const Company = require('../models/Company');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const tokenHelper = require('../utils/tokenHelper');
const apiResponse = require('../utils/apiResponse');
const emailService = require('../services/email.service');
const logger = require('../utils/logger');
const crypto = require('crypto');

/**
 * Find or create department helper for onboarding
 */
async function getOrCreateDepartment(companyId, deptName) {
  if (!deptName) return null;
  const nameClean = deptName.trim();
  let dept = await Department.findOne({ company: companyId, name: new RegExp(`^${nameClean}$`, 'i') });
  if (!dept) {
    dept = await Department.create({
      name: nameClean,
      company: companyId,
      code: nameClean.slice(0, 3).toUpperCase() + Math.floor(Math.random() * 90 + 10)
    });
  }
  return dept._id;
}

/**
 * Register a new User and a new Company (Tenant Registration).
 */
exports.register = async (req, res, next) => {
  const { firstName, lastName, email, password, role, phone, department } = req.body;
  const companyName = req.body.companyName || req.body.company?.name;

  try {
    // Check if email already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return apiResponse.sendError(res, {
        message: 'Email address already registered',
        statusCode: 409,
        code: 'EMAIL_ALREADY_EXISTS',
      });
    }

    // Step 1: Create the User placeholder
    const user = new User({
      firstName,
      lastName,
      email,
      password,
      role: role || 'company_admin', // Root registration becomes the Company Admin
      phone,
      isActive: true,
    });

    // Step 2: Create associated Company
    const company = await Company.create({
      name: companyName || `${firstName}'s Company`,
      admin: user._id,
    });

    // Assign company reference to User
    user.company = company._id;
    await user.save();

    // Step 3: Create associated Employee record
    const empId = `EMP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const mappedDesignation = user.role === 'company_admin' ? 'Company Director' : (user.role.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()));
    const deptId = department ? await getOrCreateDepartment(company._id, department) : null;

    await Employee.create({
      user: user._id,
      company: company._id,
      employeeId: empId,
      designation: mappedDesignation,
      department: deptId || undefined,
      joiningDate: new Date(),
    });

    // Step 4: Issue email verification token
    const verificationToken = tokenHelper.generateEmailToken({ id: user._id });
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 Hours
    await user.save({ validateBeforeSave: false });

    // Generate token pair
    const tokens = tokenHelper.generateTokenPair(user);
    await user.addRefreshToken(tokens.refreshToken);

    // Set cookie settings
    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    // Send welcome/verification email (non-blocking)
    emailService.sendVerificationEmail(user.email, user.fullName, verificationToken)
      .catch(err => logger.error(`❌ Failed to send email to ${user.email}: ${err.message}`));

    logger.info(`👤 User registered successfully: ${user.email} for Company: ${company.name}`);

    return apiResponse.sendCreated(res, {
      message: 'Registration successful',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
        },
        company: {
          id: company._id,
          name: company.name,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};


/**
 * Log in User and issue JWT Token pair.
 * @route POST /api/v1/auth/login
 */
exports.login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    // Find user and include hidden authentication fields
    const user = await User.findOne({ email }).select('+password +loginAttempts +lockUntil +refreshTokens');
    if (!user) {
      return apiResponse.sendUnauthorized(res, 'Invalid email or password');
    }

    // Check account status
    if (!user.isActive) {
      return apiResponse.sendForbidden(res, 'Account is deactivated. Please contact your manager.');
    }

    if (user.isLocked) {
      return apiResponse.sendForbidden(
        res,
        `Account is temporarily locked. Please try again after ${user.lockUntil.toLocaleTimeString()}`
      );
    }

    // Compare passwords
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await user.incrementLoginAttempts();
      return apiResponse.sendUnauthorized(res, 'Invalid email or password');
    }

    // Reset login attempts on success
    if (user.loginAttempts > 0) {
      user.loginAttempts = 0;
      user.lockUntil = undefined;
    }

    // Check if 2FA is enabled
    if (user.isTwoFactorEnabled) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      user.twoFactorOtpCode = otp;
      user.twoFactorOtpExpires = Date.now() + 10 * 60 * 1000;
      await user.save({ validateBeforeSave: false });

      // Send 2FA email (non-blocking)
      emailService.sendTwoFactorOtpEmail(user.email, user.fullName, otp)
        .catch(err => logger.error(`❌ Failed to send 2FA email to ${user.email}: ${err.message}`));

      // Generate temporary 2FA token
      const jwt = require('jsonwebtoken');
      const tempToken = jwt.sign(
        { id: user._id.toString(), is2FA: true },
        process.env.JWT_ACCESS_SECRET,
        { expiresIn: '10m' }
      );

      logger.info(`🔑 2FA code generated for: ${user.email}`);

      // We obfuscate the email address for user feedback
      const parts = user.email.split('@');
      const obfuscated = parts[0][0] + '*'.repeat(parts[0].length - 1) + '@' + parts[1];

      return apiResponse.sendSuccess(res, {
        message: 'Two-factor authentication code sent to your email.',
        requires2FA: true,
        email: obfuscated,
        tempToken,
      });
    }

    // Save login context details
    user.lastLogin = new Date();
    user.lastLoginIp = req.ip || req.connection?.remoteAddress;

    // Generate token pair
    const tokens = tokenHelper.generateTokenPair(user);

    // Save refresh token to user session database list
    await user.addRefreshToken(tokens.refreshToken);

    // Set cookie settings (secure cookie for HTTPOnly authentication)
    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    logger.info(`🔑 User logged in successfully: ${user.email}`);

    return apiResponse.sendSuccess(res, {
      message: 'Login successful',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          company: user.company,
          avatar: user.avatar,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Rotate Refresh Token and issue a new Access Token.
 * @route POST /api/v1/auth/refresh-token
 */
exports.refreshToken = async (req, res, next) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return apiResponse.sendError(res, {
      message: 'Refresh token is required',
      statusCode: 400,
      code: 'REFRESH_TOKEN_REQUIRED',
    });
  }

  try {
    // Verify refresh token
    const decoded = tokenHelper.verifyRefreshToken(refreshToken);

    // Find user and select refreshTokens array
    const user = await User.findById(decoded.id).select('+refreshTokens');
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      return apiResponse.sendUnauthorized(res, 'Invalid or expired session');
    }

    // Rotate token pair
    const newTokens = tokenHelper.generateTokenPair(user);

    // Update token list in DB
    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);
    await user.addRefreshToken(newTokens.refreshToken);

    // Set cookie
    res.cookie('accessToken', newTokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000,
    });

    return apiResponse.sendSuccess(res, {
      message: 'Token refreshed successfully',
      data: {
        accessToken: newTokens.accessToken,
        refreshToken: newTokens.refreshToken,
      },
    });
  } catch (error) {
    return apiResponse.sendUnauthorized(res, 'Session expired. Please login again.');
  }
};

/**
 * Request Password Reset link.
 * @route POST /api/v1/auth/forgot-password
 */
exports.forgotPassword = async (req, res, next) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      // Return 200 even if email doesn't exist for security reasons (prevents enumeration)
      return apiResponse.sendSuccess(res, {
        message: 'If the email exists, a reset link will be sent shortly.',
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 Hour

    await user.save({ validateBeforeSave: false });

    // Dispatch email
    await emailService.sendResetPasswordEmail(user.email, user.fullName, resetToken);

    return apiResponse.sendSuccess(res, {
      message: 'Password reset link sent successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset Password using token.
 * @route PUT /api/v1/auth/reset-password/:token
 */
exports.resetPassword = async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;

  try {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return apiResponse.sendError(res, {
        message: 'Token is invalid or has expired',
        statusCode: 400,
        code: 'INVALID_RESET_TOKEN',
      });
    }

    // Set new password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // Log out all active sessions on password change
    await user.save();

    logger.info(`🔒 Password reset successful for user: ${user.email}`);

    return apiResponse.sendSuccess(res, {
      message: 'Password reset successful. You may now log in.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify Email using token.
 * @route GET /api/v1/auth/verify-email/:token
 */
exports.verifyEmail = async (req, res, next) => {
  const { token } = req.params;

  try {
    const decoded = tokenHelper.verifyEmailToken(token);

    const user = await User.findById(decoded.id);
    if (!user) {
      return apiResponse.sendError(res, {
        message: 'Invalid verification token or user does not exist',
        statusCode: 400,
        code: 'INVALID_VERIFICATION_TOKEN',
      });
    }

    if (user.isEmailVerified) {
      return apiResponse.sendSuccess(res, { message: 'Email already verified' });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save({ validateBeforeSave: false });

    logger.info(`✉️ Email verified successfully for: ${user.email}`);

    return res.render('auth/verify-success', {
      title: 'Email Verified – OpsPilot',
      message: 'Your email address has been successfully verified.',
      clientUrl: process.env.CLIENT_URL,
    });
  } catch (error) {
    return res.render('auth/verify-error', {
      title: 'Verification Failed – OpsPilot',
      message: 'The verification link is invalid or has expired.',
      clientUrl: process.env.CLIENT_URL,
    });
  }
};

/**
 * Resend email verification.
 * @route POST /api/v1/auth/resend-verification
 */
exports.resendVerification = async (req, res, next) => {
  const { email } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return apiResponse.sendNotFound(res, 'User not found');
    }

    if (user.isEmailVerified) {
      return apiResponse.sendError(res, {
        message: 'This email is already verified.',
        statusCode: 400,
        code: 'EMAIL_ALREADY_VERIFIED',
      });
    }

    const verificationToken = tokenHelper.generateEmailToken({ id: user._id });
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });

    await emailService.sendVerificationEmail(user.email, user.fullName, verificationToken);

    return apiResponse.sendSuccess(res, {
      message: 'Verification email sent successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Log out user and destroy session.
 * @route POST /api/v1/auth/logout
 */
exports.logout = async (req, res, next) => {
  const { refreshToken } = req.body;

  try {
    if (refreshToken) {
      await req.user.removeRefreshToken(refreshToken);
    }

    res.clearCookie('accessToken');

    logger.info(`🚪 User logged out: ${req.user.email}`);

    return apiResponse.sendSuccess(res, {
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current logged in user details.
 * @route GET /api/v1/auth/me
 */
exports.getMe = async (req, res) => {
  return apiResponse.sendSuccess(res, {
    data: {
      user: {
        id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        fullName: req.user.fullName,
        email: req.user.email,
        phone: req.user.phone,
        role: req.user.role,
        company: req.user.company,
        avatar: req.user.avatar,
        preferences: req.user.preferences,
      },
    },
  });
};

/**
 * Update Profile Details.
 * @route PUT /api/v1/auth/update-profile
 */
exports.updateProfile = async (req, res, next) => {
  const { firstName, lastName, phone, bio } = req.body;

  try {
    if (firstName) req.user.firstName = firstName;
    if (lastName) req.user.lastName = lastName;
    if (phone) req.user.phone = phone;
    if (bio) req.user.bio = bio;

    await req.user.save();

    return apiResponse.sendSuccess(res, {
      message: 'Profile updated successfully',
      data: {
        user: {
          id: req.user._id,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          fullName: req.user.fullName,
          phone: req.user.phone,
          bio: req.user.bio,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change Password manually while authenticated.
 * @route PUT /api/v1/auth/change-password
 */
exports.changePassword = async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  try {
    // Select password field explicitly
    const user = await User.findById(req.userId).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return apiResponse.sendUnauthorized(res, 'Incorrect current password');
    }

    user.password = newPassword;
    user.refreshTokens = []; // Clear active sessions for security
    await user.save();

    logger.info(`🔒 Password updated manually by: ${user.email}`);

    return apiResponse.sendSuccess(res, {
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Profile Avatar.
 * @route PUT /api/v1/auth/update-avatar
 */
exports.updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return apiResponse.sendError(res, {
        message: 'Please upload an image file',
        statusCode: 400,
        code: 'FILE_REQUIRED',
      });
    }

    // Delete old avatar from Cloudinary if it exists
    if (req.user.avatar?.publicId) {
      const { deleteFile } = require('../services/cloudinary.service');
      await deleteFile(req.user.avatar.publicId);
    }

    req.user.avatar = {
      url: req.file.path || req.file.secure_url,
      publicId: req.file.filename,
    };

    await req.user.save();

    return apiResponse.sendSuccess(res, {
      message: 'Profile photo updated successfully',
      data: {
        avatar: req.user.avatar,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update User Theme/Notification Preferences.
 * @route PUT /api/v1/auth/preferences
 */
exports.updatePreferences = async (req, res, next) => {
  const { theme, language, notifications } = req.body;

  try {
    if (theme) req.user.preferences.theme = theme;
    if (language) req.user.preferences.language = language;
    if (notifications) {
      req.user.preferences.notifications = {
        ...req.user.preferences.notifications,
        ...notifications,
      };
    }

    await req.user.save();

    return apiResponse.sendSuccess(res, {
      message: 'Preferences updated successfully',
      data: {
        preferences: req.user.preferences,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify Two-Factor OTP code.
 * @route POST /api/v1/auth/verify-2fa
 */
exports.verify2FA = async (req, res, next) => {
  const { tempToken, otp } = req.body;

  if (!tempToken || !otp) {
    return apiResponse.sendError(res, {
      message: 'Temporary token and OTP code are required.',
      statusCode: 400,
    });
  }

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(tempToken, process.env.JWT_ACCESS_SECRET);
    if (!decoded.is2FA) {
      return apiResponse.sendUnauthorized(res, 'Invalid 2FA session');
    }

    const user = await User.findById(decoded.id).select('+password +twoFactorOtpCode +twoFactorOtpExpires +refreshTokens');
    if (!user) {
      return apiResponse.sendUnauthorized(res, 'User not found');
    }

    if (!user.twoFactorOtpCode || !user.twoFactorOtpExpires || user.twoFactorOtpExpires < Date.now()) {
      return apiResponse.sendUnauthorized(res, 'Verification code has expired or was not requested.');
    }

    if (user.twoFactorOtpCode !== otp) {
      return apiResponse.sendUnauthorized(res, 'Invalid verification code.');
    }

    // Clear OTP
    user.twoFactorOtpCode = undefined;
    user.twoFactorOtpExpires = undefined;

    // Reset login attempts on success
    user.loginAttempts = 0;
    user.lockUntil = undefined;

    // Save login context details
    user.lastLogin = new Date();
    user.lastLoginIp = req.ip || req.connection?.remoteAddress;

    // Generate token pair
    const tokens = tokenHelper.generateTokenPair(user);

    // Save refresh token to user session database list
    await user.addRefreshToken(tokens.refreshToken);

    // Set cookie settings (secure cookie for HTTPOnly authentication)
    res.cookie('accessToken', tokens.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    logger.info(`🔑 User verified 2FA successfully: ${user.email}`);

    return apiResponse.sendSuccess(res, {
      message: 'Login successful',
      data: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          company: user.company,
          avatar: user.avatar,
        },
      },
    });
  } catch (err) {
    return apiResponse.sendUnauthorized(res, 'Session expired. Please log in again.');
  }
};

/**
 * Enable or disable Two-Factor Authentication.
 * @route POST /api/v1/auth/toggle-2fa
 */
exports.toggle2FA = async (req, res, next) => {
  const { enable } = req.body;

  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return apiResponse.sendNotFound(res, 'User not found');
    }

    user.isTwoFactorEnabled = !!enable;
    await user.save();

    logger.info(`🔒 2FA toggled to ${user.isTwoFactorEnabled} for user: ${user.email}`);

    return apiResponse.sendSuccess(res, {
      message: `Two-factor authentication has been ${user.isTwoFactorEnabled ? 'enabled' : 'disabled'}.`,
      isTwoFactorEnabled: user.isTwoFactorEnabled,
    });
  } catch (error) {
    next(error);
  }
};
