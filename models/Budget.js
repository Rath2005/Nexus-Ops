/**
 * @file Budget.js
 * @description Budget allocation model.
 * Tracks budget limits per department, project, or period.
 */

const mongoose = require('mongoose');
const { BUDGET_PERIOD, EXPENSE_CATEGORIES } = require('../config/constants');

const BudgetSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Budget name is required'],
      trim: true,
    },
    period: {
      type: String,
      enum: Object.values(BUDGET_PERIOD),
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },

    // ── Scope ──────────────────────────────────────────────────────────────
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },

    // ── Amounts ────────────────────────────────────────────────────────────
    totalAmount: {
      type: Number,
      required: [true, 'Total budget amount is required'],
      min: 0,
    },
    usedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },

    // ── Category Breakdown ─────────────────────────────────────────────────
    categoryBreakdown: [
      {
        category: {
          type: String,
          enum: Object.values(EXPENSE_CATEGORIES),
        },
        allocatedAmount: { type: Number, default: 0 },
        usedAmount: { type: Number, default: 0 },
      },
    ],

    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// ── Virtual: Remaining Budget ──────────────────────────────────────────────
BudgetSchema.virtual('remainingAmount').get(function () {
  return this.totalAmount - this.usedAmount;
});

// ── Virtual: Usage Percentage ──────────────────────────────────────────────
BudgetSchema.virtual('usagePercentage').get(function () {
  if (this.totalAmount === 0) return 0;
  return parseFloat(((this.usedAmount / this.totalAmount) * 100).toFixed(1));
});

BudgetSchema.index({ company: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model('Budget', BudgetSchema);
