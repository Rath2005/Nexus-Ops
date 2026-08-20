/**
 * @file SalaryRecord.js
 * @description Monthly payroll/salary record model.
 * Stores detailed salary calculations with allowances, deductions, and net pay.
 */

const mongoose = require('mongoose');

const SalaryRecordSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    employee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ── Pay Period ─────────────────────────────────────────────────────────
    month: {
      type: Number,
      required: true,
      min: 1,
      max: 12,
    },
    year: {
      type: Number,
      required: true,
    },
    payPeriodStart: { type: Date, required: true },
    payPeriodEnd: { type: Date, required: true },

    // ── Gross Components ───────────────────────────────────────────────────
    basicSalary: { type: Number, required: true, min: 0 },
    allowances: [
      {
        name: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
        taxable: { type: Boolean, default: true },
      },
    ],
    grossSalary: { type: Number, default: 0 },

    // ── Deductions ─────────────────────────────────────────────────────────
    deductions: [
      {
        name: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
        type: {
          type: String,
          enum: ['tax', 'insurance', 'pf', 'esi', 'loan', 'advance', 'other'],
        },
      },
    ],
    totalDeductions: { type: Number, default: 0 },

    // ── Net Pay ────────────────────────────────────────────────────────────
    netSalary: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },

    // ── Attendance Summary ─────────────────────────────────────────────────
    workingDays: { type: Number, default: 0 },
    presentDays: { type: Number, default: 0 },
    absentDays: { type: Number, default: 0 },
    leaveDays: { type: Number, default: 0 },
    overtimeHours: { type: Number, default: 0 },

    // ── Payment ────────────────────────────────────────────────────────────
    isPaid: { type: Boolean, default: false },
    paidDate: { type: Date },
    paymentMethod: { type: String },
    transactionId: { type: String },

    notes: {
      type: String,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// ── Pre-save: Calculate gross and net ─────────────────────────────────────
SalaryRecordSchema.pre('save', function (next) {
  const allowanceTotal = (this.allowances || []).reduce((sum, a) => sum + a.amount, 0);
  this.grossSalary = this.basicSalary + allowanceTotal;

  const deductionTotal = (this.deductions || []).reduce((sum, d) => sum + d.amount, 0);
  this.totalDeductions = deductionTotal;
  this.netSalary = this.grossSalary - this.totalDeductions;
  next();
});

// ── Unique constraint: one salary record per employee per month/year ───────
SalaryRecordSchema.index({ company: 1, employee: 1, month: 1, year: 1 }, { unique: true });
SalaryRecordSchema.index({ company: 1, year: 1, month: 1 });

module.exports = mongoose.model('SalaryRecord', SalaryRecordSchema);
