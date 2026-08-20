/**
 * @file PurchaseOrder.js
 * @description Purchase order model.
 * Tracks requests to purchase goods/services from vendors.
 */

const mongoose = require('mongoose');
const { PO_STATUS, PAYMENT_METHODS } = require('../config/constants');

const POLineItemSchema = new mongoose.Schema({
  item: { type: String, required: true, trim: true },
  inventoryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryItem', default: null },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, default: 'piece' },
  unitPrice: { type: Number, required: true, min: 0 },
  taxRate: { type: Number, default: 0 },
  totalPrice: { type: Number },
}, { _id: true });

const PurchaseOrderSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    poNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: [true, 'Vendor is required'],
    },

    // ── Line Items ─────────────────────────────────────────────────────────
    lineItems: [POLineItemSchema],

    // ── Financials ─────────────────────────────────────────────────────────
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },

    // ── Status Workflow ────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(PO_STATUS),
      default: PO_STATUS.DRAFT,
    },

    // ── Dates ──────────────────────────────────────────────────────────────
    orderDate: { type: Date, default: Date.now },
    expectedDeliveryDate: { type: Date },
    deliveredDate: { type: Date },
    deliveryAddress: { type: String, trim: true },

    // ── Payment ────────────────────────────────────────────────────────────
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
    },
    isPaid: { type: Boolean, default: false },
    paidDate: { type: Date },

    notes: { type: String, maxlength: [1000, 'Notes cannot exceed 1000 characters'] },
    attachments: [{ url: String, publicId: String, name: String }],

    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date },
  },
  { timestamps: true }
);

// ── Pre-save: Calculate totals ─────────────────────────────────────────────
PurchaseOrderSchema.pre('save', function (next) {
  let subtotal = 0;
  let taxAmount = 0;
  this.lineItems.forEach((item) => {
    const base = item.quantity * item.unitPrice;
    const tax = (base * (item.taxRate || 0)) / 100;
    item.totalPrice = base + tax;
    subtotal += base;
    taxAmount += tax;
  });
  this.subtotal = parseFloat(subtotal.toFixed(2));
  this.taxAmount = parseFloat(taxAmount.toFixed(2));
  this.totalAmount = parseFloat((subtotal + taxAmount).toFixed(2));
  next();
});

PurchaseOrderSchema.index({ company: 1, poNumber: 1 }, { unique: true });
PurchaseOrderSchema.index({ company: 1, status: 1 });
PurchaseOrderSchema.index({ company: 1, vendor: 1 });

module.exports = mongoose.model('PurchaseOrder', PurchaseOrderSchema);
