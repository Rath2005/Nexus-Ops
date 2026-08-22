/**
 * @file Project.js
 * @description Project model. The root entity for the project management module.
 * Contains metadata, team, budget, timeline, and status tracking.
 */

const mongoose = require('mongoose');
const { PROJECT_STATUS, TASK_PRIORITY } = require('../config/constants');

const ProjectSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [200, 'Project name cannot exceed 200 characters'],
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    // ── Client ─────────────────────────────────────────────────────────────
    client: {
      name: { type: String, trim: true },
      email: { type: String, lowercase: true, trim: true },
      phone: { type: String, trim: true },
      company: { type: String, trim: true },
    },

    // ── Team ───────────────────────────────────────────────────────────────
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Project manager is required'],
    },
    teams: [
  {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team"
  }
],

    // ── Status & Priority ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(PROJECT_STATUS),
      default: PROJECT_STATUS.PLANNING,
    },
    priority: {
      type: String,
      enum: Object.values(TASK_PRIORITY),
      default: TASK_PRIORITY.MEDIUM,
    },

    // ── Timeline ───────────────────────────────────────────────────────────
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    actualEndDate: {
      type: Date,
    },

    // ── Budget ─────────────────────────────────────────────────────────────
    budget: {
      estimated: { type: Number, default: 0, min: 0 },
      actual: { type: Number, default: 0, min: 0 },
      currency: { type: String, default: 'USD' },
    },

    // ── Progress ───────────────────────────────────────────────────────────
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    // ── Tags ───────────────────────────────────────────────────────────────
    tags: [{ type: String, trim: true, lowercase: true }],

    // ── Attachments ────────────────────────────────────────────────────────
    attachments: [
      {
        url: { type: String },
        publicId: { type: String },
        name: { type: String },
        size: { type: Number },
        mimeType: { type: String },
        uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],

    // ── Project Collaboration Room ────────────────────────────────────────
    // Created explicitly by a project manager/admin.
    roomCode: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    roomEnabled: {
      type: Boolean,
      default: false,
      index: true,
    },
    roomMembers: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // ── Settings ───────────────────────────────────────────────────────────
    isArchived: {
      type: Boolean,
      default: false,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtual: Days Remaining ────────────────────────────────────────────────
ProjectSchema.virtual('daysRemaining').get(function () {
  if (!this.endDate) return null;
  const diff = new Date(this.endDate) - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
});

// ── Virtual: Is Overdue ────────────────────────────────────────────────────
ProjectSchema.virtual('isOverdue').get(function () {
  return this.status !== 'completed' && this.endDate < new Date();
});

// ── Pre-save: Auto-generate slug from name ────────────────────────────────
ProjectSchema.pre('save', async function (next) {
  if (this.isModified('name') || !this.slug) {
    let base = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    let slug = base;
    let counter = 1;
    const ProjectModel = this.constructor;
    while (await ProjectModel.findOne({ slug, company: this.company, _id: { $ne: this._id } })) {
      slug = `${base}-${counter}`;
      counter++;
    }
    this.slug = slug;
  }
  next();
});

// ── Indexes ────────────────────────────────────────────────────────────────
ProjectSchema.index({ company: 1, status: 1 });
ProjectSchema.index({ company: 1, manager: 1 });
ProjectSchema.index({ company: 1, endDate: 1 });
ProjectSchema.index({ teams: 1 });
ProjectSchema.index({ company: 1, slug: 1 });
ProjectSchema.index({ company: 1, roomCode: 1 });

module.exports = mongoose.model('Project', ProjectSchema);
