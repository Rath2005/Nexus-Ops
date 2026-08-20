/**
 * @file Vendor.js
 * @description Vendor/supplier master model.
 * Stores information about third-party vendors used for purchases and services.
 */

const mongoose = require('mongoose');

const VendorSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Vendor name is required'],
      trim: true,
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
    },
    category: {
      type: String,
      enum: ['it', 'office_supplies', 'maintenance', 'catering', 'logistics', 'consulting', 'other'],
      default: 'other',
    },

    // ── Contact ─────────────────────────────────────────────────────────────
    contactPerson: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String,
    },

    // ── Business Details ───────────────────────────────────────────────────
    taxId: { type: String, trim: true },
    registrationNumber: { type: String, trim: true },
    bankDetails: {
      bankName: { type: String, trim: true },
      accountNumber: { type: String, trim: true },
      ifscCode: { type: String, trim: true },
    },

    // ── Terms ──────────────────────────────────────────────────────────────
    paymentTerms: {
      type: String,
      enum: ['immediate', 'net_15', 'net_30', 'net_45', 'net_60'],
      default: 'net_30',
    },
    creditLimit: { type: Number, default: 0, min: 0 },

    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    notes: { type: String, maxlength: [1000, 'Notes cannot exceed 1000 characters'] },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

VendorSchema.index({ company: 1, name: 1 });
VendorSchema.index({ company: 1, category: 1 });

module.exports = mongoose.model('Vendor', VendorSchema);
