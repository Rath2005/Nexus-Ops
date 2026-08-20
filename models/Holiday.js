/**
 * @file Holiday.js
 * @description Company holiday calendar model.
 * Defines public/company holidays that affect attendance and leave calculations.
 */

const mongoose = require('mongoose');

const HolidaySchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Holiday name is required'],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, 'Holiday date is required'],
    },
    type: {
      type: String,
      enum: ['national', 'regional', 'company', 'optional'],
      default: 'company',
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    // Which branches observe this holiday (empty = all branches)
    branches: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Branch',
      },
    ],
    isRecurring: {
      type: Boolean,
      default: false, // Whether it repeats every year
    },
    year: {
      type: Number,
      required: true,
    },
  },
  { timestamps: true }
);

HolidaySchema.index({ company: 1, date: 1 });
HolidaySchema.index({ company: 1, year: 1 });

module.exports = mongoose.model('Holiday', HolidaySchema);
