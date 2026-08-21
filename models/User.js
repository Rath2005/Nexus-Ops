/**
 * @file User.js
 * @description User model — handles authentication, roles, and profile.
 * This is the core identity model; every person in the system is a User.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../config/constants');

const UserSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────────────────────────────────
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      maxlength: [50, 'First name cannot exceed 50 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      maxlength: [50, 'Last name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[\d\s\-()]{7,15}$/, 'Please provide a valid phone number'],
    },
    username: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      sparse: true,
    },

    // ── Authentication ────────────────────────────────────────────────────
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,  // Never return password in queries
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.EMPLOYEE,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },
    refreshTokens: {
      type: [String],
      select: false,
    },

    // ── Profile ────────────────────────────────────────────────────────────
    avatar: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    bio: {
      type: String,
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },

    // ── Company Association ────────────────────────────────────────────────
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,  // null for Super Admin
    },

    // ── Status & Preferences ──────────────────────────────────────────────
    isActive: {
      type: Boolean,
      default: true,
    },
    isTwoFactorEnabled: {
      type: Boolean,
      default: false,
    },
    twoFactorOtpCode: {
      type: String,
      select: false,
    },
    twoFactorOtpExpires: {
      type: Date,
      select: false,
    },
    lastLogin: {
      type: Date,
    },
    lastLoginIp: {
      type: String,
    },
    preferences: {
      theme: {
        type: String,
        enum: ['light', 'dark', 'system'],
        default: 'dark',
      },
      language: {
        type: String,
        default: 'en',
      },
      notifications: {
        email: { type: Boolean, default: true },
        push: { type: Boolean, default: true },
        taskAssigned: { type: Boolean, default: true },
        leaveUpdates: { type: Boolean, default: true },
        projectDeadlines: { type: Boolean, default: true },
        financeAlerts: { type: Boolean, default: true },
      },
    },

    // ── Login Attempt Throttle ─────────────────────────────────────────────
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },

    teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team",
    default: null
},

workspaceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Workspace",
    default: null
},

departmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Department",
    default: null
},
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Virtual: Full Name ─────────────────────────────────────────────────────
UserSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// ── Virtual: Is Account Locked ────────────────────────────────────────────
UserSchema.virtual('isLocked').get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// ── Index ──────────────────────────────────────────────────────────────────
UserSchema.index({ company: 1, role: 1 });
UserSchema.index({ company: 1, isActive: 1 });

// ── Pre-save: Hash Password ────────────────────────────────────────────────
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Pre-save: Auto-generate username ───────────────────────────────────────
UserSchema.pre('save', async function (next) {
  if (!this.username) {
    let base = '';
    if (this.firstName && this.lastName) {
      base = `${this.firstName}-${this.lastName}`;
    } else {
      base = this.email.split('@')[0];
    }
    base = base
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    
    let username = base;
    let counter = 1;
    const UserModel = this.constructor;
    while (await UserModel.findOne({ username })) {
      username = `${base}-${counter}`;
      counter++;
    }
    this.username = username;
  }
  next();
});

// ── Method: Compare Password ───────────────────────────────────────────────
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ── Method: Increment Login Attempts ──────────────────────────────────────
UserSchema.methods.incrementLoginAttempts = async function () {
  // If lock has expired, reset and start fresh
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({ $set: { loginAttempts: 1 }, $unset: { lockUntil: 1 } });
  }
  const updates = { $inc: { loginAttempts: 1 } };
  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 };
  }
  return this.updateOne(updates);
};

// ── Method: Add Refresh Token ──────────────────────────────────────────────
UserSchema.methods.addRefreshToken = async function (token) {
  // Keep only the last 5 refresh tokens (max 5 active sessions)
  this.refreshTokens = [...(this.refreshTokens || []).slice(-4), token];
  return this.save({ validateBeforeSave: false });
};

// ── Method: Remove Refresh Token ──────────────────────────────────────────
UserSchema.methods.removeRefreshToken = async function (token) {
  this.refreshTokens = (this.refreshTokens || []).filter((t) => t !== token);
  return this.save({ validateBeforeSave: false });
};



module.exports = mongoose.model('User', UserSchema);
