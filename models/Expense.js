/**
 * @file Expense.js
 * @description Employee expense claim model.
 * Tracks business expenses submitted by employees for reimbursement.
 */

const mongoose = require('mongoose');
const { EXPENSE_STATUS, EXPENSE_CATEGORIES } = require('../config/constants');

const ExpenseSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },

    // ── Expense Details ────────────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: Object.values(EXPENSE_CATEGORIES),
      required: [true, 'Expense category is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
    },
    currency: {
      type: String,
      default: 'USD',
    },
    expenseDate: {
      type: Date,
      required: [true, 'Expense date is required'],
    },

    // ── Receipts ───────────────────────────────────────────────────────────
    receipts: [
      {
        url: { type: String },
        publicId: { type: String },
        name: { type: String },
        mimeType: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Approval Workflow ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(EXPENSE_STATUS),
      default: EXPENSE_STATUS.PENDING,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
    },
    reviewNotes: {
      type: String,
      maxlength: [500, 'Review notes cannot exceed 500 characters'],
    },

    // ── Reimbursement ──────────────────────────────────────────────────────
    isReimbursable: {
      type: Boolean,
      default: true,
    },
    reimbursedAt: {
      type: Date,
    },
    reimbursedAmount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

ExpenseSchema.index({ company: 1, status: 1 });
ExpenseSchema.index({ company: 1, submittedBy: 1 });
ExpenseSchema.index({ company: 1, expenseDate: -1 });

module.exports = mongoose.model('Expense', ExpenseSchema);
