/**
 * @file Employee.js
 * @description Extended Employee profile model.
 * Links to the User model and stores HR-specific employee information.
 * Separated from User to keep auth concerns isolated from HR concerns.
 */

const mongoose = require('mongoose');
const {
  EMPLOYEE_STATUS,
  GENDER,
  EMPLOYMENT_TYPES,
} = require('../config/constants');

const EmployeeSchema = new mongoose.Schema(
  {
    // ── Link to User ───────────────────────────────────────────────────────
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    // ── Employee ID ────────────────────────────────────────────────────────
    employeeId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    qrCode: {
      type: String, // Base64 QR code image
    },

    // ── Job Information ────────────────────────────────────────────────────
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
    },
    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
    },
    reportingManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    employmentType: {
      type: String,
      enum: Object.values(EMPLOYMENT_TYPES),
      default: EMPLOYMENT_TYPES.FULL_TIME,
    },
    status: {
      type: String,
      enum: Object.values(EMPLOYEE_STATUS),
      default: EMPLOYEE_STATUS.ACTIVE,
    },
    joiningDate: {
      type: Date,
      required: [true, 'Joining date is required'],
    },
    probationEndDate: {
      type: Date,
    },
    confirmationDate: {
      type: Date,
    },
    resignationDate: {
      type: Date,
    },
    terminationDate: {
      type: Date,
    },
    exitReason: {
      type: String,
      maxlength: [500, 'Exit reason cannot exceed 500 characters'],
    },

    // ── Personal Information ───────────────────────────────────────────────
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: Object.values(GENDER),
    },
    maritalStatus: {
      type: String,
      enum: ['single', 'married', 'divorced', 'widowed'],
    },
    nationality: {
      type: String,
      trim: true,
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
    },

    // ── Address ────────────────────────────────────────────────────────────
    permanentAddress: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },
    currentAddress: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },
    isSameAddress: {
      type: Boolean,
      default: false,
    },

    // ── Emergency Contact ──────────────────────────────────────────────────
    emergencyContacts: [
      {
        name: { type: String, required: true },
        relationship: { type: String, required: true },
        phone: { type: String, required: true },
        email: { type: String },
        address: { type: String },
        isPrimary: { type: Boolean, default: false },
      },
    ],

    // ── Identity Documents ─────────────────────────────────────────────────
    documents: [
      {
        type: {
          type: String,
          enum: ['passport', 'national_id', 'driving_license', 'pan_card', 'aadhaar', 'other'],
        },
        number: { type: String, trim: true },
        expiryDate: { type: Date },
        fileUrl: { type: String },
        filePublicId: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Bank Details ───────────────────────────────────────────────────────
    bankDetails: {
      bankName: { type: String, trim: true },
      accountNumber: { type: String, trim: true },
      ifscCode: { type: String, trim: true },
      accountType: {
        type: String,
        enum: ['savings', 'current', 'salary'],
        default: 'salary',
      },
      branchName: { type: String, trim: true },
    },

    // ── Education ─────────────────────────────────────────────────────────
    education: [
      {
        degree: { type: String },
        institution: { type: String },
        fieldOfStudy: { type: String },
        startYear: { type: Number },
        endYear: { type: Number },
        grade: { type: String },
      },
    ],

    // ── Work Experience ────────────────────────────────────────────────────
    previousEmployment: [
      {
        company: { type: String },
        designation: { type: String },
        startDate: { type: Date },
        endDate: { type: Date },
        responsibilities: { type: String },
      },
    ],

    // ── Skills ─────────────────────────────────────────────────────────────
    skills: [{ type: String, trim: true }],

    // ── Leave Balance ──────────────────────────────────────────────────────
    leaveBalance: {
      annual: { type: Number, default: 21 },
      sick: { type: Number, default: 10 },
      casual: { type: Number, default: 7 },
      maternity: { type: Number, default: 0 },
      paternity: { type: Number, default: 0 },
      unpaid: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtual: Years of Service ──────────────────────────────────────────────
EmployeeSchema.virtual('yearsOfService').get(function () {
  if (!this.joiningDate) return 0;
  const diff = Date.now() - new Date(this.joiningDate).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
});

// ── Indexes ────────────────────────────────────────────────────────────────
EmployeeSchema.index({ company: 1, employeeId: 1 }, { unique: true });
EmployeeSchema.index({ company: 1, department: 1 });
EmployeeSchema.index({ company: 1, status: 1 });

module.exports = mongoose.model('Employee', EmployeeSchema);
