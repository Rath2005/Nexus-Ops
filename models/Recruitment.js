/**
 * @file Recruitment.js
 * @description Job posting and recruitment pipeline model.
 * Manages open positions, applicants, and hiring workflow.
 */

const mongoose = require('mongoose');
const { RECRUITMENT_STATUS, EMPLOYMENT_TYPES } = require('../config/constants');

const ApplicantSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: { type: String, trim: true },
  linkedin: { type: String, trim: true },
  portfolio: { type: String, trim: true },
  resumeUrl: { type: String },
  resumePublicId: { type: String },
  coverLetter: { type: String, maxlength: [3000, 'Cover letter cannot exceed 3000 characters'] },
  currentCompany: { type: String, trim: true },
  currentRole: { type: String, trim: true },
  expectedSalary: { type: Number },
  noticePeriod: { type: Number, default: 30 }, // Days
  yearsOfExperience: { type: Number, default: 0 },
  source: {
    type: String,
    enum: ['job_portal', 'linkedin', 'referral', 'website', 'walk_in', 'other'],
    default: 'job_portal',
  },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: {
    type: String,
    enum: ['applied', 'screening', 'shortlisted', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'],
    default: 'applied',
  },
  rating: { type: Number, min: 1, max: 5 },
  notes: { type: String, maxlength: [2000, 'Notes cannot exceed 2000 characters'] },
  appliedAt: { type: Date, default: Date.now },
}, { _id: true, timestamps: true });

const RecruitmentSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch' },

    // ── Job Details ────────────────────────────────────────────────────────
    jobTitle: { type: String, required: [true, 'Job title is required'], trim: true },
    jobCode: { type: String, trim: true, uppercase: true },
    description: { type: String, required: [true, 'Job description is required'] },
    responsibilities: [{ type: String, trim: true }],
    requirements: [{ type: String, trim: true }],
    skills: [{ type: String, trim: true }],
    experienceMin: { type: Number, default: 0, min: 0 },
    experienceMax: { type: Number, default: 10, min: 0 },
    educationLevel: {
      type: String,
      enum: ['high_school', 'diploma', 'bachelors', 'masters', 'phd', 'any'],
      default: 'bachelors',
    },

    // ── Employment ─────────────────────────────────────────────────────────
    employmentType: {
      type: String,
      enum: Object.values(EMPLOYMENT_TYPES),
      default: EMPLOYMENT_TYPES.FULL_TIME,
    },
    salaryRangeMin: { type: Number, min: 0 },
    salaryRangeMax: { type: Number, min: 0 },
    currency: { type: String, default: 'USD' },
    isSalaryVisible: { type: Boolean, default: false },

    // ── Status & Pipeline ──────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(RECRUITMENT_STATUS),
      default: RECRUITMENT_STATUS.OPEN,
    },
    openings: { type: Number, default: 1, min: 1 },
    filled: { type: Number, default: 0, min: 0 },
    openDate: { type: Date, default: Date.now },
    closeDate: { type: Date },

    // ── Applicants ─────────────────────────────────────────────────────────
    applicants: [ApplicantSchema],

    hiringManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

RecruitmentSchema.virtual('applicantCount').get(function () {
  return this.applicants ? this.applicants.length : 0;
});

RecruitmentSchema.index({ company: 1, status: 1 });
RecruitmentSchema.index({ company: 1, department: 1 });

module.exports = mongoose.model('Recruitment', RecruitmentSchema);
