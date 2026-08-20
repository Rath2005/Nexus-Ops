/**
 * @file Task.js
 * @description Kanban task model.
 * Represents individual work items within a project, supporting
 * drag-and-drop kanban columns, dependencies, and rich metadata.
 */

const mongoose = require('mongoose');
const { TASK_STATUS, TASK_PRIORITY } = require('../config/constants');

const TaskSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [300, 'Task title cannot exceed 300 characters'],
    },
    description: {
      type: String,
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    taskNumber: {
      type: Number, // Auto-incremented per project
    },

    // ── Associations ───────────────────────────────────────────────────────
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },

    team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team",
    required: true,
    index: true,
},
    milestone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Milestone',
      default: null,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },

    // ── Assignment ─────────────────────────────────────────────────────────
    assignedTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    // ── Status & Priority ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(TASK_STATUS),
      default: TASK_STATUS.TODO,
    },
    priority: {
      type: String,
      enum: Object.values(TASK_PRIORITY),
      default: TASK_PRIORITY.MEDIUM,
    },

    // ── Kanban Position ────────────────────────────────────────────────────
    position: {
      type: Number,
      default: 0, // Used for ordering within a kanban column
    },

    // ── Timeline ───────────────────────────────────────────────────────────
    startDate: {
      type: Date,
    },
    dueDate: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
    estimatedHours: {
      type: Number,
      default: 0,
      min: 0,
    },
    loggedHours: {
      type: Number,
      default: 0,
      min: 0,
    },

    // ── Dependencies ───────────────────────────────────────────────────────
    dependencies: [
      {
        task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
        type: {
          type: String,
          enum: ['blocks', 'is_blocked_by', 'relates_to'],
          default: 'is_blocked_by',
        },
      },
    ],

    // ── Tags & Labels ──────────────────────────────────────────────────────
    tags: [{ type: String, trim: true, lowercase: true }],
    labels: [
      {
        name: { type: String, trim: true },
        color: { type: String, default: '#6366f1' },
      },
    ],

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

    // ── Checklist ──────────────────────────────────────────────────────────
    checklist: [
      {
        item: { type: String, required: true },
        isCompleted: { type: Boolean, default: false },
        completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        completedAt: { type: Date },
      },
    ],

    // ── Watchers (users following this task) ──────────────────────────────
    watchers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtual: Is Overdue ────────────────────────────────────────────────────
TaskSchema.virtual('isOverdue').get(function () {
  return (
    this.status !== TASK_STATUS.DONE &&
    this.dueDate &&
    this.dueDate < new Date()
  );
});

// ── Virtual: Checklist Progress ────────────────────────────────────────────
TaskSchema.virtual('checklistProgress').get(function () {
  if (!this.checklist || this.checklist.length === 0) return 0;
  const done = this.checklist.filter((c) => c.isCompleted).length;
  return Math.round((done / this.checklist.length) * 100);
});

// ── Indexes ────────────────────────────────────────────────────────────────
TaskSchema.index({ project: 1, status: 1, position: 1 });
TaskSchema.index({ company: 1, assignedTo: 1 });
TaskSchema.index({ company: 1, dueDate: 1 });
TaskSchema.index({ project: 1, taskNumber: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('Task', TaskSchema);
