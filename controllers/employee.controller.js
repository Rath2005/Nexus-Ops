/**
 * @file employee.controller.js
 * @description Full CRUD for employee management with multi-tenant scoping.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError, sendPaginated } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const Employee   = require('../models/Employee');
const User       = require('../models/User');
const Leave      = require('../models/Leave');
const Attendance = require('../models/Attendance');

// ── List All Employees ────────────────────────────────────────────────────────
exports.getAllEmployees = asyncHandler(async (req, res) => {
  const { page = 1, limit = 15, search, department, status, employmentType, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };

  if (status)         filter.status = status;
  if (employmentType) filter.employmentType = employmentType;
  if (department)     filter.department = department;

  let query = Employee.find(filter)
    .populate('user', 'firstName lastName email avatar phone')
    .populate('department', 'name')
    .populate('reportingManager', 'firstName lastName')
    .sort(sort)
    .lean();

  if (search) {
    // Post-populate search on user fields via aggregation
    const searchRegex = new RegExp(search, 'i');
    const userIds = await User.find({
      $or: [{ fullName: searchRegex }, { email: searchRegex }],
    }).distinct('_id');
    filter.user = { $in: userIds };
    query = Employee.find(filter)
      .populate('user', 'firstName lastName email avatar phone')
      .populate('department', 'name')
      .sort(sort)
      .lean();
  }

  const { data, meta } = await paginate(Employee, filter, { page, limit, sort,
    populate: [
      { path: 'user', select: 'firstName lastName email avatar phone' },
      { path: 'department', select: 'name' },
    ]
  });

  sendSuccess(res, data, 'Employees fetched', meta);
});

// ── Create Employee ───────────────────────────────────────────────────────────
exports.createEmployee = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, designation, department, joiningDate, employmentType, phone } = req.body;

  // Check if user already exists
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) return sendError(res, 409, 'A user with this email already exists');

  // Auto-generate employee ID
  const count = await Employee.countDocuments({ company: req.companyId });
  const employeeId = `EMP${String(count + 1).padStart(4, '0')}`;

  // Create user account
  const user = await User.create({
    firstName,
    lastName,
    email: email.toLowerCase(),
    password: password || 'OpsPilot@123',
    role: 'employee',
    company: req.companyId,
    phone,
    isVerified: true,
  });

  // Create employee profile
  const employee = await Employee.create({
    user: user._id,
    company: req.companyId,
    employeeId,
    designation,
    department,
    joiningDate: joiningDate || new Date(),
    employmentType: employmentType || 'full_time',
    status: 'active',
  });

  await employee.populate('user', 'firstName lastName email avatar phone');
  sendSuccess(res, employee, 'Employee created successfully', null, 201);
});

// ── Get My Profile ────────────────────────────────────────────────────────────
exports.getMyProfile = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ user: req.userId, company: req.companyId })
    .populate('user', 'firstName lastName email avatar phone')
    .populate('department', 'name')
    .populate('reportingManager', 'firstName lastName email');
  if (!emp) return sendError(res, 404, 'Employee profile not found');
  sendSuccess(res, emp, 'Profile fetched');
});

// ── Update Profile Avatar ──────────────────────────────────────────────────────
exports.updateAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'Please select an image file to upload.' });
  }

  const user = await User.findById(req.userId);
  if (!user) return sendError(res, 404, 'User not found');

  // Set avatar details from Cloudinary upload
  user.avatar = {
    url: req.file.path,
    publicId: req.file.filename,
  };
  await user.save();

  sendSuccess(res, user.avatar, 'Profile picture updated successfully');
});

// ── Get Directory ─────────────────────────────────────────────────────────────
exports.getDirectory = asyncHandler(async (req, res) => {
  const employees = await Employee.find({ company: req.companyId, status: 'active' })
    .populate('user', 'firstName lastName email avatar phone')
    .populate('department', 'name')
    .select('user department designation employeeId status')
    .sort('designation')
    .lean();
  sendSuccess(res, employees, 'Directory fetched');
});

// ── Get Single Employee ───────────────────────────────────────────────────────
exports.getEmployee = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ _id: req.params.id, company: req.companyId })
    .populate('user', 'firstName lastName email avatar phone')
    .populate('department', 'name')
    .populate('branch', 'name')
    .populate('team', 'name')
    .populate('reportingManager', 'firstName lastName email');
  if (!emp) return sendError(res, 404, 'Employee not found');
  sendSuccess(res, emp, 'Employee fetched');
});

// ── Update Employee ───────────────────────────────────────────────────────────
exports.updateEmployee = asyncHandler(async (req, res) => {
  const emp = await Employee.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('user', 'firstName lastName email avatar');
  if (!emp) return sendError(res, 404, 'Employee not found');
  sendSuccess(res, emp, 'Employee updated');
});

// ── Delete Employee ───────────────────────────────────────────────────────────
exports.deleteEmployee = asyncHandler(async (req, res) => {
  const emp = await Employee.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!emp) return sendError(res, 404, 'Employee not found');
  await User.findByIdAndUpdate(emp.user, { isActive: false });
  sendSuccess(res, null, 'Employee removed');
});

// ── Update Status ─────────────────────────────────────────────────────────────
exports.updateEmployeeStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const emp = await Employee.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status },
    { new: true }
  );
  if (!emp) return sendError(res, 404, 'Employee not found');
  sendSuccess(res, emp, `Status updated to ${status}`);
});

// ── Add Document ──────────────────────────────────────────────────────────────
exports.addDocument = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ _id: req.params.id, company: req.companyId });
  if (!emp) return sendError(res, 404, 'Employee not found');
  const doc = { ...req.body };
  if (req.file) { doc.fileUrl = req.file.path; doc.filePublicId = req.file.filename; }
  emp.documents.push(doc);
  await emp.save();
  sendSuccess(res, emp.documents, 'Document added');
});

// ── Delete Document ───────────────────────────────────────────────────────────
exports.deleteDocument = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ _id: req.params.id, company: req.companyId });
  if (!emp) return sendError(res, 404, 'Employee not found');
  emp.documents = emp.documents.filter(d => d._id.toString() !== req.params.docId);
  await emp.save();
  sendSuccess(res, null, 'Document removed');
});

// ── Leave Balance ─────────────────────────────────────────────────────────────
exports.getLeaveBalance = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ _id: req.params.id, company: req.companyId }).select('leaveBalance');
  if (!emp) return sendError(res, 404, 'Employee not found');
  sendSuccess(res, emp.leaveBalance, 'Leave balance fetched');
});

// ── Attendance Summary ────────────────────────────────────────────────────────
exports.getAttendanceSummary = asyncHandler(async (req, res) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const summary = await Attendance.aggregate([
    { $match: { employee: emp._id, company: req.companyId, date: { $gte: start } } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  sendSuccess(res, summary, 'Attendance summary fetched');
});

// ── QR Code ───────────────────────────────────────────────────────────────────
exports.getQRCode = asyncHandler(async (req, res) => {
  const emp = await Employee.findOne({ _id: req.params.id, company: req.companyId }).select('qrCode employeeId');
  if (!emp) return sendError(res, 404, 'Employee not found');
  sendSuccess(res, { qrCode: emp.qrCode, employeeId: emp.employeeId }, 'QR code fetched');
});
