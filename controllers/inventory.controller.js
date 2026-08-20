/**
 * @file inventory.controller.js
 * @description Inventory item management, supplier/vendor master data, and Purchase Orders.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const InventoryItem  = require('../models/InventoryItem');
const PurchaseOrder  = require('../models/PurchaseOrder');
const Vendor         = require('../models/Vendor');

// ── Inventory Items ────────────────────────────────────────────────────────
exports.getAllItems = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, category, search, lowStock, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (category) filter.category = category;
  if (search)   filter.$or = [{ name: new RegExp(search, 'i') }, { sku: new RegExp(search, 'i') }];
  if (lowStock === 'true') filter.$expr = { $lte: ['$quantity', '$reorderLevel'] };
  const { data, meta } = await paginate(InventoryItem, filter, { page, limit, sort });
  sendSuccess(res, data, 'Inventory items fetched', meta);
});

exports.createItem = asyncHandler(async (req, res) => {
  const count = await InventoryItem.countDocuments({ company: req.companyId });
  const sku = req.body.sku || `SKU-${String(count + 1).padStart(5, '0')}`;
  const item = await InventoryItem.create({ ...req.body, sku, company: req.companyId, addedBy: req.userId });
  sendSuccess(res, item, 'Inventory item created', null, 201);
});

exports.getItem = asyncHandler(async (req, res) => {
  const item = await InventoryItem.findOne({ _id: req.params.id, company: req.companyId });
  if (!item) return sendError(res, 404, 'Item not found');
  sendSuccess(res, item, 'Item fetched');
});

exports.updateItem = asyncHandler(async (req, res) => {
  const item = await InventoryItem.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId }, { $set: req.body }, { new: true }
  );
  if (!item) return sendError(res, 404, 'Item not found');
  sendSuccess(res, item, 'Item updated');
});

exports.deleteItem = asyncHandler(async (req, res) => {
  const item = await InventoryItem.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!item) return sendError(res, 404, 'Item not found');
  sendSuccess(res, null, 'Item deleted');
});

exports.adjustStock = asyncHandler(async (req, res) => {
  const { adjustment, reason } = req.body; // positive = add, negative = subtract
  const item = await InventoryItem.findOne({ _id: req.params.id, company: req.companyId });
  if (!item) return sendError(res, 404, 'Item not found');
  item.quantity = Math.max(0, item.quantity + adjustment);
  item.stockAdjustments = item.stockAdjustments || [];
  item.stockAdjustments.push({ adjustment, reason, adjustedBy: req.userId, date: new Date() });
  await item.save();
  sendSuccess(res, item, 'Stock adjusted');
});

exports.getLowStockItems = asyncHandler(async (req, res) => {
  const items = await InventoryItem.find({
    company: req.companyId,
    $expr: { $lte: ['$quantity', '$reorderLevel'] }
  }).sort('quantity').lean();
  sendSuccess(res, items, `${items.length} low stock items`);
});

exports.getInventoryStats = asyncHandler(async (req, res) => {
  const [total, lowStock, totalValue] = await Promise.all([
    InventoryItem.countDocuments({ company: req.companyId }),
    InventoryItem.countDocuments({ company: req.companyId, $expr: { $lte: ['$quantity', '$reorderLevel'] } }),
    InventoryItem.aggregate([
      { $match: { company: req.companyId } },
      { $group: { _id: null, value: { $sum: { $multiply: ['$quantity', '$unitCost'] } } } },
    ]).then(r => r[0]?.value || 0),
  ]);
  sendSuccess(res, { total, lowStock, totalValue }, 'Inventory stats fetched');
});

// ── Vendor / Supplier Management ───────────────────────────────────────────
exports.getAllVendors = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const filter = { company: req.companyId };
  if (search) {
    filter.$or = [
      { name: new RegExp(search, 'i') },
      { contactPerson: new RegExp(search, 'i') },
      { email: new RegExp(search, 'i') }
    ];
  }
  const { data, meta } = await paginate(Vendor, filter, { page, limit, sort: 'name' });
  sendSuccess(res, data, 'Vendors fetched', meta);
});

exports.createVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.create({ ...req.body, company: req.companyId, createdBy: req.userId });
  sendSuccess(res, vendor, 'Vendor created', null, 201);
});

exports.getVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findOne({ _id: req.params.id, company: req.companyId });
  if (!vendor) return sendError(res, 404, 'Vendor not found');
  sendSuccess(res, vendor, 'Vendor fetched');
});

exports.updateVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!vendor) return sendError(res, 404, 'Vendor not found');
  sendSuccess(res, vendor, 'Vendor updated');
});

exports.deleteVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!vendor) return sendError(res, 404, 'Vendor not found');
  sendSuccess(res, null, 'Vendor deleted');
});

// ── Purchase Orders (PO) ───────────────────────────────────────────────────
exports.getAllPurchaseOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, status, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (status) filter.status = status;
  const { data, meta } = await paginate(PurchaseOrder, filter, {
    page, limit, sort,
    populate: [{ path: 'vendor', select: 'name email' }]
  });
  sendSuccess(res, data, 'Purchase orders fetched', meta);
});

exports.getPurchaseOrders = exports.getAllPurchaseOrders; // Support both names

exports.getPurchaseOrder = asyncHandler(async (req, res) => {
  const po = await PurchaseOrder.findOne({ _id: req.params.id, company: req.companyId })
    .populate('vendor')
    .populate('requestedBy', 'fullName email')
    .populate('approvedBy', 'fullName email');
  if (!po) return sendError(res, 404, 'Purchase Order not found');
  sendSuccess(res, po, 'Purchase Order fetched');
});

exports.createPurchaseOrder = asyncHandler(async (req, res) => {
  const count = await PurchaseOrder.countDocuments({ company: req.companyId });
  const poNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
  const po = await PurchaseOrder.create({
    ...req.body,
    poNumber,
    company: req.companyId,
    requestedBy: req.userId
  });
  sendSuccess(res, po, 'Purchase order created', null, 201);
});

exports.updatePurchaseOrder = asyncHandler(async (req, res) => {
  const po = await PurchaseOrder.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!po) return sendError(res, 404, 'Purchase Order not found');
  sendSuccess(res, po, 'Purchase Order updated');
});

exports.approvePurchaseOrder = asyncHandler(async (req, res) => {
  const { status } = req.body; // approved or rejected
  const po = await PurchaseOrder.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId, status: 'pending' },
    { status, approvedBy: req.userId, approvedAt: new Date() },
    { new: true }
  );
  if (!po) return sendError(res, 404, 'Pending Purchase Order not found');
  sendSuccess(res, po, `Purchase Order status updated to ${status}`);
});

exports.receivePurchaseOrder = asyncHandler(async (req, res) => {
  // Marks purchase order items as received and increments inventory quantities
  const po = await PurchaseOrder.findOne({ _id: req.params.id, company: req.companyId });
  if (!po) return sendError(res, 404, 'Purchase Order not found');
  if (po.status === 'received') return sendError(res, 400, 'Purchase Order already received');

  // Loop through line items and add stock to inventory
  for (const line of po.lineItems) {
    if (line.inventoryItem) {
      await InventoryItem.findByIdAndUpdate(line.inventoryItem, {
        $inc: { quantity: line.quantity }
      });
    }
  }

  po.status = 'received';
  po.deliveredDate = new Date();
  await po.save();

  sendSuccess(res, po, 'Purchase Order received, inventory quantities updated');
});
