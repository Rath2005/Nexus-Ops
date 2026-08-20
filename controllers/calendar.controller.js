/**
 * @file calendar.controller.js
 * @description Calendar events and company holidays.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const Event   = require('../models/Event');
const Holiday = require('../models/Holiday');

exports.getEvents = asyncHandler(async (req, res) => {
  const { start, end } = req.query;
  const filter = { company: req.companyId };
  if (start && end) filter.startDate = { $gte: new Date(start), $lte: new Date(end) };
  const events = await Event.find(filter)
    .populate('createdBy', 'fullName')
    .sort('startDate').lean();
  sendSuccess(res, events, 'Events fetched');
});

exports.createEvent = asyncHandler(async (req, res) => {
  const event = await Event.create({ ...req.body, company: req.companyId, createdBy: req.userId });
  sendSuccess(res, event, 'Event created', null, 201);
});

exports.getEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ _id: req.params.id, company: req.companyId });
  if (!event) return sendError(res, 404, 'Event not found');
  sendSuccess(res, event, 'Event fetched');
});

exports.updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId }, { $set: req.body }, { new: true }
  );
  if (!event) return sendError(res, 404, 'Event not found');
  sendSuccess(res, event, 'Event updated');
});

exports.deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!event) return sendError(res, 404, 'Event not found');
  sendSuccess(res, null, 'Event deleted');
});

exports.rsvpEvent = asyncHandler(async (req, res) => {
  const { status } = req.body; // 'accepted', 'declined', 'tentative'
  if (!['accepted', 'declined', 'tentative'].includes(status)) {
    return sendError(res, 400, 'Invalid RSVP status');
  }

  const event = await Event.findOne({ _id: req.params.id, company: req.companyId });
  if (!event) return sendError(res, 404, 'Event not found');

  const index = event.attendees.findIndex(a => a.user?.toString() === req.userId);
  if (index !== -1) {
    event.attendees[index].status = status;
    event.attendees[index].respondedAt = new Date();
  } else {
    event.attendees.push({
      user: req.userId,
      status: status,
      respondedAt: new Date()
    });
  }

  await event.save();
  sendSuccess(res, event, 'RSVP updated successfully');
});

exports.getHolidays = asyncHandler(async (req, res) => {
  const { year } = req.query;
  const filter = { company: req.companyId };
  if (year) {
    filter.date = { $gte: new Date(`${year}-01-01`), $lte: new Date(`${year}-12-31`) };
  }
  const holidays = await Holiday.find(filter).sort('date').lean();
  sendSuccess(res, holidays, 'Holidays fetched');
});

exports.createHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.create({ ...req.body, company: req.companyId });
  sendSuccess(res, holiday, 'Holiday created', null, 201);
});

exports.deleteHoliday = asyncHandler(async (req, res) => {
  const holiday = await Holiday.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!holiday) return sendError(res, 404, 'Holiday not found');
  sendSuccess(res, null, 'Holiday deleted');
});
