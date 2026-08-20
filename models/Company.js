/**
 * @file Company.js
 * @description Company (tenant) model. The root entity for multi-tenancy.
 * Every data record in the system belongs to a Company.
 */

const mongoose = require('mongoose');

const CompanySchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    registrationNumber: {
      type: String,
      trim: true,
    },
    taxId: {
      type: String,
      trim: true,
    },
    industry: {
      type: String,
      trim: true,
    },
    companySize: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
    },
    foundedYear: {
      type: Number,
      min: 1800,
      max: new Date().getFullYear(),
    },

    // ── Contact & Location ─────────────────────────────────────────────────
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },

    // ── Branding ───────────────────────────────────────────────────────────
    logo: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    primaryColor: {
      type: String,
      default: '#6366f1',
    },
    favicon: {
      type: String,
      default: '',
    },

    // ── Admin & Subscription ───────────────────────────────────────────────
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    subscription: {
      plan: {
        type: String,
        enum: ['free', 'starter', 'professional', 'enterprise'],
        default: 'free',
      },
      startDate: { type: Date, default: Date.now },
      endDate: { type: Date },
      isActive: { type: Boolean, default: true },
      maxEmployees: { type: Number, default: 10 },
      maxProjects: { type: Number, default: 5 },
      maxStorageGB: { type: Number, default: 1 },
    },

    // ── Settings ───────────────────────────────────────────────────────────
    settings: {
      timezone: { type: String, default: 'UTC' },
      currency: { type: String, default: 'USD' },
      currencySymbol: { type: String, default: '$' },
      dateFormat: { type: String, default: 'MM/DD/YYYY' },
      workingDays: {
        type: [String],
        default: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
      },
      workingHours: {
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' },
      },
      fiscalYearStart: { type: String, default: 'january' },
      leavePolicy: {
        annualLeaves: { type: Number, default: 21 },
        sickLeaves: { type: Number, default: 10 },
        casualLeaves: { type: Number, default: 7 },
        carryForward: { type: Boolean, default: false },
        maxCarryForwardDays: { type: Number, default: 0 },
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Index ──────────────────────────────────────────────────────────────────
CompanySchema.index({ admin: 1 });

// ── Pre-save: Auto-generate slug from name ────────────────────────────────
CompanySchema.pre('save', function (next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }
  next();
});

module.exports = mongoose.model('Company', CompanySchema);
