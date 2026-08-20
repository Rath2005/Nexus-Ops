/**
 * @file asset.controller.js
 * @description Asset tracking and assignment management.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const Asset           = require('../models/Asset');
const AssetAssignment = require('../models/AssetAssignment');
const Maintenance     = require('../models/Maintenance');

exports.getAllAssets = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, status, category, search, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (status)   filter.status = status;
  if (category) filter.category = category;
  if (search)   filter.$or = [{ name: new RegExp(search, 'i') }, { assetTag: new RegExp(search, 'i') }];
  const { data, meta } = await paginate(Asset, filter, { page, limit, sort });
  sendSuccess(res, data, 'Assets fetched', meta);
});

exports.createAsset = asyncHandler(async (req, res) => {
  const count = await Asset.countDocuments({ company: req.companyId });
  const assetTag = `AST-${String(count + 1).padStart(4, '0')}`;
  const asset = await Asset.create({ ...req.body, company: req.companyId, assetTag, addedBy: req.userId });
  sendSuccess(res, asset, 'Asset created', null, 201);
});

exports.getAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findOne({ _id: req.params.id, company: req.companyId });
  if (!asset) return sendError(res, 404, 'Asset not found');
  const assignments = await AssetAssignment.find({ asset: asset._id, company: req.companyId })
    .populate('assignedTo', 'fullName avatar')
    .sort('-assignedAt')
    .limit(10);
  sendSuccess(res, { asset, assignments }, 'Asset fetched');
});

exports.updateAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId }, { $set: req.body }, { new: true }
  );
  if (!asset) return sendError(res, 404, 'Asset not found');
  sendSuccess(res, asset, 'Asset updated');
});

exports.deleteAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!asset) return sendError(res, 404, 'Asset not found');
  sendSuccess(res, null, 'Asset deleted');
});

exports.assignAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status: 'assigned', assignedTo: req.body.userId }, { new: true }
  );
  if (!asset) return sendError(res, 404, 'Asset not found');
  await AssetAssignment.create({
    asset: asset._id, assignedTo: req.body.userId,
    company: req.companyId, assignedBy: req.userId,
    assignedAt: new Date(), notes: req.body.notes,
  });
  sendSuccess(res, asset, 'Asset assigned');
});

exports.returnAsset = asyncHandler(async (req, res) => {
  const asset = await Asset.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status: 'available', assignedTo: null }, { new: true }
  );
  if (!asset) return sendError(res, 404, 'Asset not found');
  await AssetAssignment.findOneAndUpdate(
    { asset: asset._id, returnedAt: null, company: req.companyId },
    { returnedAt: new Date(), returnNote: req.body.note }
  );
  sendSuccess(res, asset, 'Asset returned');
});

exports.getAssetStats = asyncHandler(async (req, res) => {
  const stats = await Asset.aggregate([
    { $match: { company: req.companyId } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  const total = await Asset.countDocuments({ company: req.companyId });
  sendSuccess(res, { total, byStatus: stats }, 'Asset stats fetched');
});

exports.getAssetHistory = asyncHandler(async (req, res) => {
  const history = await AssetAssignment.find({ asset: req.params.id, company: req.companyId })
    .populate('assignedTo', 'fullName email')
    .populate('assignedBy', 'fullName email')
    .sort('-assignedAt')
    .lean();
  sendSuccess(res, history, 'Asset assignment history fetched');
});

exports.getMaintenanceLogs = asyncHandler(async (req, res) => {
  const logs = await Maintenance.find({ asset: req.params.id, company: req.companyId })
    .sort('-scheduledDate').lean();
  sendSuccess(res, logs, 'Maintenance logs fetched');
});

exports.createMaintenanceLog = asyncHandler(async (req, res) => {
  const log = await Maintenance.create({ ...req.body, asset: req.params.id, company: req.companyId, loggedBy: req.userId });
  sendSuccess(res, log, 'Maintenance logged', null, 201);
});

exports.updateMaintenanceLog = asyncHandler(async (req, res) => {
  const log = await Maintenance.findOneAndUpdate(
    { _id: req.params.logId, asset: req.params.id, company: req.companyId },
    { $set: req.body },
    { new: true }
  );
  if (!log) return sendError(res, 404, 'Maintenance log not found');
  sendSuccess(res, log, 'Maintenance log updated');
});
