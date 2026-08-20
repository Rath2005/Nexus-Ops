/**
 * @file Team.js
 * @description Team model. A team is a cross-functional group within
 * a department, working together on projects.
 */

const mongoose = require('mongoose');

const TeamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Team name is required'],
      trim: true,
      maxlength: [100, 'Team name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    invitation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Invitation",
    default: null
},

createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
},
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    status: {
    type: String,
    enum: ["Active", "Archived"],
    default: "Active"
},

    workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    default: null
},




  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Virtual: member count
TeamSchema.virtual('memberCount').get(function () {
  return this.members ? this.members.length : 0;
});

TeamSchema.index({ company: 1, department: 1 });

module.exports = mongoose.model('Team', TeamSchema);
