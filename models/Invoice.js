/**
 * @file Invoice.js
 * @description Invoice model for the Finance module.
 * Tracks client invoices with line items, taxes, discounts, and payment status.
 */

const mongoose = require('mongoose');
const { INVOICE_STATUS, PAYMENT_METHODS } = require('../config/constants');

const LineItemSchema = new mongoose.Schema({
  description: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  taxRate: { type: Number, default: 0, min: 0, max: 100 },
  discount: { type: Number, default: 0, min: 0 },
  amount: { type: Number }, // Calculated: qty * unitPrice - discount + tax
}, { _id: true });

const InvoiceSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    invoiceNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },

    // ── Client ─────────────────────────────────────────────────────────────
    client: {
      name: { type: String, required: true, trim: true },
      email: { type: String, lowercase: true, trim: true },
      phone: { type: String, trim: true },
      company: { type: String, trim: true },
      address: {
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String,
      },
      taxId: { type: String, trim: true },
    },

    // ── Project Reference ──────────────────────────────────────────────────
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },

    // ── Line Items ─────────────────────────────────────────────────────────
    lineItems: [LineItemSchema],

    // ── Financials ─────────────────────────────────────────────────────────
    subtotal: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    amountPaid: { type: Number, default: 0 },
    balanceDue: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },

    // ── Dates ──────────────────────────────────────────────────────────────
    issueDate: { type: Date, required: true, default: Date.now },
    dueDate: { type: Date, required: true },
    paidDate: { type: Date },

    // ── Status ─────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(INVOICE_STATUS),
      default: INVOICE_STATUS.DRAFT,
    },

    // ── Payment Details ────────────────────────────────────────────────────
    paymentMethod: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
    },
    paymentReference: { type: String, trim: true },

    // ── Terms & Notes ──────────────────────────────────────────────────────
    terms: { type: String, maxlength: [1000, 'Terms cannot exceed 1000 characters'] },
    notes: { type: String, maxlength: [1000, 'Notes cannot exceed 1000 characters'] },
    footer: { type: String },

    // ── Reminders ─────────────────────────────────────────────────────────
    reminderSentAt: [{ type: Date }],
    viewedAt: [{ type: Date }],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// ── Pre-save: Calculate totals ─────────────────────────────────────────────
InvoiceSchema.pre('save', function (next) {
  let subtotal = 0;
  let taxAmount = 0;
  let discountAmount = 0;

  this.lineItems.forEach((item) => {
    const baseAmount = item.quantity * item.unitPrice;
    const itemDiscount = item.discount || 0;
    const itemTax = ((baseAmount - itemDiscount) * (item.taxRate || 0)) / 100;
    item.amount = baseAmount - itemDiscount + itemTax;
    subtotal += baseAmount;
    discountAmount += itemDiscount;
    taxAmount += itemTax;
  });

  this.subtotal = parseFloat(subtotal.toFixed(2));
  this.taxAmount = parseFloat(taxAmount.toFixed(2));
  this.discountAmount = parseFloat(discountAmount.toFixed(2));
  this.totalAmount = parseFloat((subtotal - discountAmount + taxAmount).toFixed(2));
  this.balanceDue = parseFloat((this.totalAmount - this.amountPaid).toFixed(2));
  next();
});

// ── Indexes ────────────────────────────────────────────────────────────────
InvoiceSchema.index({ company: 1, invoiceNumber: 1 }, { unique: true });
InvoiceSchema.index({ company: 1, status: 1 });
InvoiceSchema.index({ company: 1, dueDate: 1 });

module.exports = mongoose.model('Invoice', InvoiceSchema);
