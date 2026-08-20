/**
 * @file Payment.js
 * @description Payment transaction record model.
 * Records all financial transactions including invoice payments and salary payments.
 */

const mongoose = require('mongoose');
const { PAYMENT_METHODS } = require('../config/constants');

const PaymentSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    // ── Polymorphic Reference ─────────────────────────────────────────────
    onModel: {
      type: String,
      required: true,
      enum: ['Invoice', 'SalaryRecord', 'Expense'],
    },
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: 'onModel',
    },

    // ── Payment Details ────────────────────────────────────────────────────
    amount: {
      type: Number,
      required: [true, 'Payment amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    currency: {
      type: String,
      default: 'USD',
    },
    paymentDate: {
      type: Date,
      required: [true, 'Payment date is required'],
      default: Date.now,
    },
    method: {
      type: String,
      enum: Object.values(PAYMENT_METHODS),
      required: [true, 'Payment method is required'],
    },
    transactionId: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

PaymentSchema.index({ company: 1, paymentDate: -1 });
PaymentSchema.index({ reference: 1, onModel: 1 });

module.exports = mongoose.model('Payment', PaymentSchema);
