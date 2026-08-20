/**
 * @file setting.controller.js
 * @description Company settings and user preferences management.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const Setting = require('../models/Setting');
const Company = require('../models/Company');
const User    = require('../models/User');

exports.getSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne({ company: req.companyId });
  if (!settings) {
    settings = await Setting.create({ company: req.companyId, createdBy: req.userId });
  }
  sendSuccess(res, settings, 'Settings fetched');
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const settings = await Setting.findOneAndUpdate(
    { company: req.companyId },
    { $set: { ...req.body, updatedBy: req.userId } },
    { new: true, upsert: true }
  );
  sendSuccess(res, settings, 'Settings updated');
});

// Aliases for company routes
exports.getCompanySettings = exports.getSettings;
exports.updateCompanySettings = exports.updateSettings;

exports.getCompanyProfile = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.companyId);
  if (!company) return sendError(res, 404, 'Company not found');
  sendSuccess(res, company, 'Company profile fetched');
});

exports.updateCompanyProfile = asyncHandler(async (req, res) => {
  const company = await Company.findByIdAndUpdate(
    req.companyId, { $set: req.body }, { new: true, runValidators: true }
  );
  if (!company) return sendError(res, 404, 'Company not found');
  sendSuccess(res, company, 'Company profile updated');
});

exports.getMyPreferences = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).select('preferences theme language');
  sendSuccess(res, user, 'Preferences fetched');
});

exports.updateMyPreferences = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.userId, { $set: { preferences: req.body } }, { new: true }
  ).select('preferences theme language');
  sendSuccess(res, user, 'Preferences updated');
});

// Aliases for user preference routes
exports.getUserSettings = exports.getMyPreferences;
exports.updateUserSettings = exports.updateMyPreferences;

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.userId).select('+password');
  const valid = await user.comparePassword(currentPassword);
  if (!valid) return sendError(res, 400, 'Current password is incorrect');
  user.password = newPassword;
  await user.save();
  sendSuccess(res, null, 'Password changed successfully');
});

exports.getAuditLog = asyncHandler(async (req, res) => {
  const AuditLog = require('../models/AuditLog');
  const { page = 1, limit = 30 } = req.query;
  const { paginate } = require('../utils/pagination');
  const { data, meta } = await paginate(AuditLog, { company: req.companyId }, {
    page, limit, sort: '-createdAt',
    populate: [{ path: 'performedBy', select: 'fullName' }]
  });
  sendSuccess(res, data, 'Audit log fetched', meta);
});
