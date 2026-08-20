/**
 * @file Interview.js
 * @description Interview scheduling and feedback model.
 * Tracks interview rounds, interviewers, and evaluation scores.
 */

const mongoose = require('mongoose');
const { INTERVIEW_STATUS } = require('../config/constants');

const FeedbackSchema = new mongoose.Schema({
  interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  technicalScore: { type: Number, min: 1, max: 10 },
  communicationScore: { type: Number, min: 1, max: 10 },
  culturalFitScore: { type: Number, min: 1, max: 10 },
  overallScore: { type: Number, min: 1, max: 10 },
  strengths: { type: String },
  weaknesses: { type: String },
  comments: { type: String },
  recommendation: {
    type: String,
    enum: ['strong_yes', 'yes', 'maybe', 'no', 'strong_no'],
  },
  submittedAt: { type: Date, default: Date.now },
}, { _id: true });

const InterviewSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    recruitment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Recruitment',
      required: true,
    },
    applicantIndex: {
      type: Number, // Index into Recruitment.applicants array
      required: true,
    },

    // ── Interview Details ──────────────────────────────────────────────────
    round: { type: Number, default: 1, min: 1 },
    type: {
      type: String,
      enum: ['phone_screen', 'video', 'in_person', 'technical', 'hr', 'panel', 'final'],
      required: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'Interview Round',
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Interview date and time is required'],
    },
    duration: { type: Number, default: 60 }, // Minutes
    location: { type: String, trim: true },
    meetingLink: { type: String, trim: true },

    // ── Interviewers ───────────────────────────────────────────────────────
    interviewers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],

    // ── Status ─────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(INTERVIEW_STATUS),
      default: INTERVIEW_STATUS.SCHEDULED,
    },

    // ── Feedback ───────────────────────────────────────────────────────────
    feedbacks: [FeedbackSchema],

    // ── Outcome ────────────────────────────────────────────────────────────
    outcome: {
      type: String,
      enum: ['selected', 'rejected', 'on_hold', 'next_round'],
    },
    outcomeNotes: { type: String },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

InterviewSchema.index({ recruitment: 1, round: 1 });
InterviewSchema.index({ company: 1, scheduledAt: 1 });
InterviewSchema.index({ interviewers: 1 });

module.exports = mongoose.model('Interview', InterviewSchema);
