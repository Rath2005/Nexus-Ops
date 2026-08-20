/**
 * @file tokenHelper.js
 * @description JWT token generation, verification, and management utilities.
 */

const jwt = require('jsonwebtoken');

/**
 * Generate a JWT access token (short-lived).
 * @param {object} payload - Token payload (user id, role, company).
 * @returns {string} Signed JWT access token.
 */
const generateAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRE || '8h',
    algorithm: 'HS256',
  });
};

/**
 * Generate a JWT refresh token (long-lived).
 * @param {object} payload - Token payload.
 * @returns {string} Signed JWT refresh token.
 */
const generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
    algorithm: 'HS256',
  });
};

/**
 * Generate an email verification token (24-hour expiry).
 * @param {object} payload - Token payload (userId, email).
 * @returns {string} Signed email verification token.
 */
const generateEmailToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_EMAIL_SECRET, {
    expiresIn: '24h',
  });
};

/**
 * Verify and decode a JWT access token.
 * @param {string} token - JWT token string.
 * @returns {object} Decoded token payload.
 * @throws {JsonWebTokenError|TokenExpiredError} If verification fails.
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
};

/**
 * Verify and decode a JWT refresh token.
 * @param {string} token - JWT refresh token string.
 * @returns {object} Decoded token payload.
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

/**
 * Verify and decode an email verification token.
 * @param {string} token - Email JWT token string.
 * @returns {object} Decoded token payload.
 */
const verifyEmailToken = (token) => {
  return jwt.verify(token, process.env.JWT_EMAIL_SECRET);
};

/**
 * Create both access and refresh token pair for a user.
 * @param {object} user - User Mongoose document.
 * @returns {{ accessToken: string, refreshToken: string }}
 */
const generateTokenPair = (user) => {
  const payload = {
    id: user._id.toString(),
    role: user.role,
    company: user.company?.toString() || null,
    email: user.email,
  };
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateEmailToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifyEmailToken,
  generateTokenPair,
};
