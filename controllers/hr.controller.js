/**
 * @file hr.controller.js
 * @description HR module: leaves, attendance, payroll, recruitment.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const Leave       = require('../models/Leave');
const Attendance  = require('../models/Attendance');
const SalaryRecord = require('../models/SalaryRecord');
const Recruitment = require('../models/Recruitment');
const Employee    = require('../models/Employee');

// ── Leaves ────────────────────────────────────────────────────────────────────
exports.getLeaves = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, status, leaveType, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (status)    filter.status = status;
  if (leaveType) filter.leaveType = leaveType;
  const { data, meta } = await paginate(Leave, filter, {
    page, limit, sort,
    populate: [{ path: 'employee', select: 'employeeId designation', populate: { path: 'user', select: 'firstName lastName avatar' } }]
  });
  sendSuccess(res, data, 'Leaves fetched', meta);
});

exports.applyLeave = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ user: req.userId, company: req.companyId });
  if (!emp) return sendError(res, 404, 'Employee profile not found');
  const leave = await Leave.create({ ...req.body, employee: emp._id, company: req.companyId, status: 'pending' });
  sendSuccess(res, leave, 'Leave application submitted', null, 201);
});

exports.approveLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status: req.body.status, approvedBy: req.userId, approvedAt: new Date(), rejectionReason: req.body.rejectionReason },
    { new: true }
  );
  if (!leave) return sendError(res, 404, 'Leave not found');
  sendSuccess(res, leave, `Leave ${req.body.status}`);
});

exports.cancelLeave = asyncHandler(async (req, res) => {
  const leave = await Leave.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId, status: 'pending' },
    { status: 'cancelled' }, { new: true }
  );
  if (!leave) return sendError(res, 404, 'Leave not found or already processed');
  sendSuccess(res, leave, 'Leave cancelled');
});

// ── Attendance ────────────────────────────────────────────────────────────────
exports.getAttendance = asyncHandler(async (req, res) => {
  const { page = 1, limit = 30, date, employeeId, sort = '-date' } = req.query;
  const filter = { company: req.companyId };
  if (date)       filter.date = { $gte: new Date(date), $lt: new Date(new Date(date).getTime() + 86400000) };
  if (employeeId) filter.employee = employeeId;
  const { data, meta } = await paginate(Attendance, filter, {
    page, limit, sort,
    populate: [{ path: 'employee', select: 'employeeId', populate: { path: 'user', select: 'firstName lastName avatar' } }]
  });
  sendSuccess(res, data, 'Attendance fetched', meta);
});

exports.markAttendance = asyncHandler(async (req, res) => {
  const { employeeId, status, date, checkIn, checkOut, note } = req.body;
  const record = await Attendance.findOneAndUpdate(
    { employee: employeeId, date: new Date(date || new Date().toDateString()), company: req.companyId },
    { status, checkIn, checkOut, note, markedBy: req.userId },
    { upsert: true, new: true }
  );
  sendSuccess(res, record, 'Attendance marked');
});

exports.clockIn = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ user: req.userId, company: req.companyId });
  if (!emp) return sendError(res, 404, 'Employee profile not found');
  const today = new Date(new Date().toDateString());
  const record = await Attendance.findOneAndUpdate(
    { employee: emp._id, date: today, company: req.companyId },
    { status: 'present', checkIn: new Date(), company: req.companyId },
    { upsert: true, new: true }
  );
  sendSuccess(res, record, 'Clocked in successfully');
});

exports.clockOut = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ user: req.userId, company: req.companyId });
  if (!emp) return sendError(res, 404, 'Employee profile not found');
  const today = new Date(new Date().toDateString());
  const record = await Attendance.findOneAndUpdate(
    { employee: emp._id, date: today, company: req.companyId },
    { checkOut: new Date() }, { new: true }
  );
  if (!record) return sendError(res, 400, 'No clock-in record found for today');
  sendSuccess(res, record, 'Clocked out successfully');
});

// ── Payroll ───────────────────────────────────────────────────────────────────
exports.getPayrollRecords = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, month, year, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (month) filter.month = parseInt(month);
  if (year)  filter.year  = parseInt(year);
  const { data, meta } = await paginate(SalaryRecord, filter, {
    page, limit, sort,
    populate: [{ path: 'employee', select: 'employeeId designation', populate: { path: 'user', select: 'firstName lastName' } }]
  });
  sendSuccess(res, data, 'Payroll records fetched', meta);
});

exports.createPayrollRecord = asyncHandler(async (req, res) => {
  const record = await SalaryRecord.create({ ...req.body, company: req.companyId, processedBy: req.userId });
  sendSuccess(res, record, 'Payroll record created', null, 201);
});

// ── Recruitment ───────────────────────────────────────────────────────────────
exports.getJobPostings = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, status, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (status) filter.status = status;
  const { data, meta } = await paginate(Recruitment, filter, { page, limit, sort });
  sendSuccess(res, data, 'Job postings fetched', meta);
});

exports.createJobPosting = asyncHandler(async (req, res) => {
  const job = await Recruitment.create({ ...req.body, company: req.companyId, createdBy: req.userId });
  sendSuccess(res, job, 'Job posting created', null, 201);
});

exports.updateJobPosting = asyncHandler(async (req, res) => {
  const job = await Recruitment.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId }, { $set: req.body }, { new: true }
  );
  if (!job) return sendError(res, 404, 'Job posting not found');
  sendSuccess(res, job, 'Job posting updated');
});

exports.getHRSummary = asyncHandler(async (req, res) => {
  const [totalLeaves, pendingLeaves, presentToday, openJobs] = await Promise.all([
    Leave.countDocuments({ company: req.companyId }),
    Leave.countDocuments({ company: req.companyId, status: 'pending' }),
    Attendance.countDocuments({ company: req.companyId, date: { $gte: new Date(new Date().toDateString()) }, status: 'present' }),
    Recruitment.countDocuments({ company: req.companyId, status: 'open' }),
  ]);
  sendSuccess(res, { totalLeaves, pendingLeaves, presentToday, openJobs }, 'HR summary fetched');
});
