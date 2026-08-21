/**
 * @file InventoryItem.js
 * @description Office inventory item model.
 * Tracks consumable supplies and non-IT equipment with stock levels.
 */

const mongoose = require('mongoose');

const InventoryItemSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    sku: {
      type: String,
      trim: true,
      uppercase: true,
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['stationery', 'furniture', 'electronics', 'cleaning', 'pantry', 'safety', 'other'],
      required: [true, 'Category is required'],
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    unit: {
      type: String,
      enum: ['piece', 'box', 'pack', 'kg', 'liter', 'meter', 'set', 'other'],
      default: 'piece',
    },

    // ── Stock ──────────────────────────────────────────────────────────────
    currentStock: { type: Number, default: 0, min: 0 },
    minStockLevel: { type: Number, default: 5, min: 0 },
    maxStockLevel: { type: Number, default: 100, min: 0 },
    reorderPoint: { type: Number, default: 10, min: 0 },
    reorderQuantity: { type: Number, default: 20, min: 0 },

    // ── Pricing ────────────────────────────────────────────────────────────
    unitCost: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'USD' },

    // ── Vendor ─────────────────────────────────────────────────────────────
    preferredVendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
    },

    // ── Storage ────────────────────────────────────────────────────────────
    location: { type: String, trim: true },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      default: null,
    },

    images: [{ url: String, publicId: String }],
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// ── Virtual: Is Low Stock ──────────────────────────────────────────────────
InventoryItemSchema.virtual('isLowStock').get(function () {
  return this.currentStock <= this.reorderPoint;
});

// ── Virtual: Stock Value ───────────────────────────────────────────────────
InventoryItemSchema.virtual('stockValue').get(function () {
  return parseFloat((this.currentStock * this.unitCost).toFixed(2));
});

// ── Pre-save: Auto-generate slug from name ────────────────────────────────
InventoryItemSchema.pre('save', async function (next) {
  if (this.isModified('name') || !this.slug) {
    let base = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = base;
    let counter = 1;
    const InventoryItemModel = this.constructor;
    while (await InventoryItemModel.findOne({ slug, company: this.company, _id: { $ne: this._id } })) {
      slug = `${base}-${counter}`;
      counter++;
    }
    this.slug = slug;
  }
  next();
});

InventoryItemSchema.index({ company: 1, sku: 1 }, { sparse: true });
InventoryItemSchema.index({ company: 1, category: 1 });
InventoryItemSchema.index({ company: 1, category: 1, slug: 1 });

module.exports = mongoose.model('InventoryItem', InventoryItemSchema);
