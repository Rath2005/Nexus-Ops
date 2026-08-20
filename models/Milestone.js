/**
 * @file Milestone.js
 * @description Project milestone model.
 * Represents key deliverable checkpoints within a project.
 */

const mongoose = require('mongoose');
const { MILESTONE_STATUS } = require('../config/constants');

const MilestoneSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Milestone name is required'],
      trim: true,
      maxlength: [200, 'Milestone name cannot exceed 200 characters'],
    },
    description: {
      type: String,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    completedDate: {
      type: Date,
    },
    status: {
      type: String,
      enum: Object.values(MILESTONE_STATUS),
      default: MILESTONE_STATUS.PENDING,
    },
    // % of project this milestone represents
    weight: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    deliverables: [{ type: String, trim: true }],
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
  },
  { timestamps: true }
);

MilestoneSchema.index({ project: 1, dueDate: 1 });

module.exports = mongoose.model('Milestone', MilestoneSchema);
