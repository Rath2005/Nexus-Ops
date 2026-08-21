/**
 * @file project.controller.js
 * @description Full CRUD for projects + tasks + milestones.
 */
'use strict';

const mongoose = require('mongoose');
const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const Project   = require('../models/Project');
const Task      = require('../models/Task');
const Milestone = require('../models/Milestone');

// Helper to resolve project ID from ID or slug
async function resolveProjectId(paramId, companyId) {
  if (mongoose.Types.ObjectId.isValid(paramId)) {
    return paramId;
  }
  const project = await Project.findOne({ slug: paramId, company: companyId }).select('_id');
  return project ? project._id : null;
}

// ── List Projects ─────────────────────────────────────────────────────────────
exports.getAllProjects = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, status, search, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (status) filter.status = status;
  if (search) filter.name = new RegExp(search, 'i');

  const { data, meta } = await paginate(Project, filter, {
    page, limit, sort,
    populate: [{ path: 'manager', select: 'firstName lastName avatar' }, { path: 'teams', populate: { path: 'lead', select: 'firstName lastName email' } }]
  });
  sendSuccess(res, data, 'Projects fetched', meta);
});

// ── Create Project ────────────────────────────────────────────────────────────
exports.createProject = asyncHandler(async (req, res) => {
  const project = await Project.create({ ...req.body, company: req.companyId, createdBy: req.userId });
  sendSuccess(res, project, 'Project created', null, 201);
});

// ── Get Single Project ────────────────────────────────────────────────────────
exports.getProject = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const project = await Project.findOne({ _id: projectId, company: req.companyId })
    .populate('manager', 'firstName lastName email avatar')
    .populate({
      path: 'teams',
      populate: {
        path: 'lead',
        select: 'firstName lastName email'
      }
    })
    .populate('client', 'name email');
  if (!project) return sendError(res, 404, 'Project not found');
  sendSuccess(res, project, 'Project fetched');
});

// ── Update Project ────────────────────────────────────────────────────────────
exports.updateProject = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const project = await Project.findOneAndUpdate(
    { _id: projectId, company: req.companyId },
    { $set: req.body }, { new: true, runValidators: true }
  );
  if (!project) return sendError(res, 404, 'Project not found');
  sendSuccess(res, project, 'Project updated');
});

// ── Delete Project ────────────────────────────────────────────────────────────
exports.deleteProject = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const project = await Project.findOneAndDelete({ _id: projectId, company: req.companyId });
  if (!project) return sendError(res, 404, 'Project not found');
  await Task.deleteMany({ project: project._id, company: req.companyId });
  await Milestone.deleteMany({ project: project._id, company: req.companyId });
  sendSuccess(res, null, 'Project and all related tasks deleted');
});

// ── Get Project Tasks ─────────────────────────────────────────────────────────
exports.getProjectTasks = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const tasks = await Task.find({ project: projectId, company: req.companyId })
    .populate('assignee', 'firstName lastName avatar')
    .sort('status priority')
    .lean();
  // Group by status for kanban
  const kanban = tasks.reduce((acc, t) => {
    acc[t.status] = acc[t.status] || [];
    acc[t.status].push(t);
    return acc;
  }, {});
  sendSuccess(res, { tasks, kanban }, 'Project tasks fetched');
});

// ── Update Project Status ─────────────────────────────────────────────────────
exports.updateProjectStatus = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const project = await Project.findOneAndUpdate(
    { _id: projectId, company: req.companyId },
    { status: req.body.status }, { new: true }
  );
  if (!project) return sendError(res, 404, 'Project not found');
  sendSuccess(res, project, `Project status updated to ${req.body.status}`);
});

// ── Project Milestones ────────────────────────────────────────────────────────
exports.getMilestones = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const milestones = await Milestone.find({ project: projectId, company: req.companyId })
    .sort('dueDate')
    .lean();
  sendSuccess(res, milestones, 'Milestones fetched');
});

exports.createMilestone = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const milestone = await Milestone.create({
    ...req.body,
    project: projectId,
    company: req.companyId,
    createdBy: req.userId
  });
  sendSuccess(res, milestone, 'Milestone created', null, 201);
});

exports.updateMilestone = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const milestone = await Milestone.findOneAndUpdate(
    { _id: req.params.milestoneId, project: projectId, company: req.companyId },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!milestone) return sendError(res, 404, 'Milestone not found');
  sendSuccess(res, milestone, 'Milestone updated');
});

// ── Project Attachments ───────────────────────────────────────────────────────
exports.addAttachment = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const project = await Project.findOne({ _id: projectId, company: req.companyId });
  if (!project) return sendError(res, 404, 'Project not found');
  
  const attachment = {
    name: req.body.name || req.file?.originalname || 'Attachment',
    url: req.file ? req.file.path : req.body.url,
    publicId: req.file ? req.file.filename : undefined,
    uploadedBy: req.userId,
    uploadedAt: new Date()
  };

  project.attachments = project.attachments || [];
  project.attachments.push(attachment);
  await project.save();
  sendSuccess(res, project.attachments, 'Attachment added');
});

exports.deleteAttachment = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const project = await Project.findOne({ _id: projectId, company: req.companyId });
  if (!project) return sendError(res, 404, 'Project not found');

  project.attachments = (project.attachments || []).filter(
    a => a._id.toString() !== req.params.attachmentId
  );
  await project.save();
  sendSuccess(res, null, 'Attachment deleted');
});

// ── Project Statistics ────────────────────────────────────────────────────────
exports.getProjectStats = asyncHandler(async (req, res) => {
  const [total, active, completed, overdue] = await Promise.all([
    Project.countDocuments({ company: req.companyId }),
    Project.countDocuments({ company: req.companyId, status: { $in: ['active','in_progress'] } }),
    Project.countDocuments({ company: req.companyId, status: 'completed' }),
    Project.countDocuments({ company: req.companyId, endDate: { $lt: new Date() }, status: { $nin: ['completed','cancelled'] } }),
  ]);
  sendSuccess(res, { total, active, completed, overdue }, 'Project stats fetched');
});

// ── Project Timeline ──────────────────────────────────────────────────────────
exports.getProjectTimeline = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const milestones = await Milestone.find({ project: projectId, company: req.companyId })
    .select('name dueDate status')
    .sort('dueDate')
    .lean();
  const tasks = await Task.find({ project: projectId, company: req.companyId })
    .select('title dueDate status priority')
    .sort('dueDate')
    .lean();

  const timeline = [
    ...milestones.map(m => ({ name: m.name, date: m.dueDate, type: 'milestone', status: m.status })),
    ...tasks.map(t => ({ name: t.title, date: t.dueDate, type: 'task', status: t.status, priority: t.priority }))
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  sendSuccess(res, timeline, 'Project timeline fetched');
});

// ── Assign Team To Project ─────────────────────────────────────────────
exports.assignTeamToProject = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) return sendError(res, 404, 'Project not found');

  const { teamId } = req.body;

  const project = await Project.findOne({
    _id: projectId,
    company: req.companyId
  });

  if (!project)
    return sendError(res, 404, "Project not found");

  if (!project.teams.includes(teamId)) {
    project.teams.push(teamId);
    await project.save();
  }

  sendSuccess(res, project, "Team assigned successfully");
});
