/**
 * @file auth.middleware.js
 * @description JWT authentication middleware.
 * Verifies the Bearer token, attaches the decoded user to req.user,
 * and injects req.companyId for multi-tenant scoping.
 */

const { verifyAccessToken } = require('../utils/tokenHelper');
const { sendUnauthorized } = require('../utils/apiResponse');
const User = require('../models/User');
const asyncHandler = require('./asyncHandler');

/**
 * Protect routes — requires a valid JWT access token in the Authorization header.
 * Attaches req.user (full user document) and req.companyId.
 */
const protect = asyncHandler(async (req, res, next) => {
  let token;

  // Extract token from Authorization header or cookie
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies?.accessToken) {
    token = req.cookies.accessToken;
  }

  if (!token) {
    return sendUnauthorized(res, 'No authentication token provided');
  }

  // Verify token
  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendUnauthorized(res, 'Token expired. Please refresh your session.');
    }
    return sendUnauthorized(res, 'Invalid authentication token');
  }

  // Fetch fresh user from DB (ensures revoked users are caught)
  const user = await User.findById(decoded.id).select('+refreshTokens');

  if (!user) {
    return sendUnauthorized(res, 'User no longer exists');
  }

  if (!user.isActive) {
    return sendUnauthorized(res, 'Your account has been deactivated. Contact your administrator.');
  }

  if (user.isLocked) {
    return sendUnauthorized(res, 'Your account is temporarily locked due to multiple failed login attempts.');
  }

  // Attach user and company context to request
  req.user = user;
  req.userId = user._id.toString();
  req.companyId = user.company?.toString() || null;
  req.userRole = user.role;

  next();
});

/**
 * Optional authentication — attaches user if token present but doesn't block.
 * Useful for routes that behave differently for authenticated vs guest users.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id);
    if (user && user.isActive) {
      req.user = user;
      req.userId = user._id.toString();
      req.companyId = user.company?.toString() || null;
    }
  } catch {
    // Ignore invalid token — just proceed as unauthenticated
  }
  next();
});

/**
 * Protect page/view routes — redirects to login instead of returning JSON errors.
 */
const protectPage = asyncHandler(async (req, res, next) => {
  let token = req.cookies?.accessToken;

  if (!token) {
    return res.redirect('/auth/login?reason=session_expired');
  }

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.id).select('+refreshTokens');

    if (!user || !user.isActive || user.isLocked) {
      res.clearCookie('accessToken');
      return res.redirect('/auth/login?reason=session_expired');
    }

    req.user = user;
    req.userId = user._id.toString();
    req.companyId = user.company?.toString() || null;
    req.userRole = user.role;

    res.locals.user = user;
    next();
  } catch (err) {
    res.clearCookie('accessToken');
    return res.redirect('/auth/login?reason=session_expired');
  }
});

module.exports = { protect, optionalAuth, protectPage };
