/**
 * @file Asset.js
 * @description IT Asset catalog model.
 * Tracks all company-owned hardware and equipment.
 */

const mongoose = require('mongoose');
const { ASSET_TYPES, ASSET_STATUS } = require('../config/constants');

const AssetSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    // ── Identity ─────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Asset name is required'],
      trim: true,
    },
    assetTag: {
      type: String,
      required: [true, 'Asset tag is required'],
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      enum: Object.values(ASSET_TYPES),
      required: [true, 'Asset type is required'],
    },
    brand: { type: String, trim: true },
    model: { type: String, trim: true },
    serialNumber: { type: String, trim: true },
    description: { type: String, maxlength: [1000, 'Description cannot exceed 1000 characters'] },

    // ── Status ─────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(ASSET_STATUS),
      default: ASSET_STATUS.AVAILABLE,
    },

    // ── Purchase Details ───────────────────────────────────────────────────
    purchaseDate: { type: Date },
    purchasePrice: { type: Number, min: 0 },
    purchasedFrom: { type: String, trim: true },
    invoiceNumber: { type: String, trim: true },
    warrantyExpiry: { type: Date },

    // ── Current Assignment ─────────────────────────────────────────────────
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    assignedDate: { type: Date },
    location: { type: String, trim: true },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },

    // ── Specifications ─────────────────────────────────────────────────────
    specifications: {
      type: Map,
      of: String,
    },

    // ── Images ─────────────────────────────────────────────────────────────
    images: [
      {
        url: { type: String },
        publicId: { type: String },
      },
    ],

    notes: { type: String, maxlength: [500, 'Notes cannot exceed 500 characters'] },
    isActive: { type: Boolean, default: true },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// ── Virtual: Is Under Warranty ─────────────────────────────────────────────
AssetSchema.virtual('isUnderWarranty').get(function () {
  return this.warrantyExpiry && this.warrantyExpiry > new Date();
});

// ── Indexes ────────────────────────────────────────────────────────────────
AssetSchema.index({ company: 1, assetTag: 1 }, { unique: true });
AssetSchema.index({ company: 1, status: 1 });
AssetSchema.index({ company: 1, type: 1 });

module.exports = mongoose.model('Asset', AssetSchema);
