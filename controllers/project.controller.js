/**
 * @file project.controller.js
 * @description Full CRUD for projects + tasks + milestones.
 */
'use strict';

const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const { ROLES } = require('../config/constants');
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
  const payload = { ...req.body };

  // Never trust company/creator/manager identifiers coming from the browser.
  payload.company = req.companyId;
  payload.createdBy = req.userId;

  // A project created from the normal UI belongs to the logged-in project manager.
  // Admins may explicitly select another manager, but the manager must belong to
  // the same company.
  if (
    payload.manager &&
    [ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN].includes(req.user.role)
  ) {
    const manager = await User.findOne({
      _id: payload.manager,
      company: req.companyId,
      isActive: true,
    }).select('_id');

    if (!manager) {
      return sendError(res, {
        statusCode: 400,
        message: 'Selected project manager is invalid.',
      });
    }

    payload.manager = manager._id;
  } else {
    payload.manager = req.userId;
  }

  // The existing form sends budget as a single number while the model stores
  // an object. Normalize it here so project creation does not fail.
  if (payload.budget !== undefined && typeof payload.budget !== 'object') {
    payload.budget = {
      estimated: Number(payload.budget) || 0,
      actual: 0,
      currency: 'USD',
    };
  }

  const project = await Project.create(payload);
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


/* ───────────────────────────────────────────────────────────────────────────
   Project Collaboration Rooms
   A room is a project-scoped collaboration space. The manager/admin creates
   the room and shares the generated code with the project team.
─────────────────────────────────────────────────────────────────────────── */

const generateRoomCode = () =>
  `NXS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

async function createUniqueRoomCode() {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = generateRoomCode();
    const exists = await Project.exists({ roomCode: code });
    if (!exists) return code;
  }
  throw new Error('Could not generate a unique project room code.');
}

function canManageProjectRoom(req, project) {
  return (
    [ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN].includes(req.user.role) ||
    project.manager?.toString() === req.userId ||
    project.createdBy?.toString() === req.userId
  );
}

function isRoomMember(project, userId) {
  return (project.roomMembers || []).some(
    member => member.user?.toString() === userId
  );
}

// POST /api/projects/:id/room
exports.createProjectRoom = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) {
    return sendError(res, { statusCode: 404, message: 'Project not found' });
  }

  const project = await Project.findOne({
    _id: projectId,
    company: req.companyId,
  });

  if (!project) {
    return sendError(res, { statusCode: 404, message: 'Project not found' });
  }

  if (!canManageProjectRoom(req, project)) {
    return sendError(res, {
      statusCode: 403,
      message: 'Only the project manager or company admin can create the room.',
    });
  }

  if (!project.roomCode) {
    project.roomCode = await createUniqueRoomCode();
  }

  project.roomEnabled = true;

  if (!isRoomMember(project, req.userId)) {
    project.roomMembers.push({ user: req.userId });
  }

  await project.save();

  sendSuccess(res, {
    projectId: project._id,
    projectName: project.name,
    roomCode: project.roomCode,
    roomEnabled: project.roomEnabled,
    memberCount: project.roomMembers.length,
  }, 'Project room is ready');
});

// POST /api/projects/join-room
exports.joinProjectRoom = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();

  if (!/^NXS-[A-F0-9]{6}$/.test(code)) {
    return sendError(res, {
      statusCode: 400,
      message: 'Enter a valid project room code, for example NXS-1A2B3C.',
    });
  }

  const project = await Project.findOne({
    roomCode: code,
    roomEnabled: true,
    company: req.companyId,
    isArchived: false,
  });

  if (!project) {
    return sendError(res, {
      statusCode: 404,
      message: 'Project room not found or no longer active.',
    });
  }

  // If the project has teams assigned, require the joining user to belong to
  // one of those teams. Project/company admins and the manager can always join.
  const privileged = [ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN].includes(req.user.role) ||
    project.manager?.toString() === req.userId;

  if (!privileged && project.teams?.length) {
    const user = await User.findById(req.userId).select('teamId');
    const allowed = user?.teamId &&
      project.teams.some(teamId => teamId.toString() === user.teamId.toString());

    if (!allowed) {
      return sendError(res, {
        statusCode: 403,
        message: 'You are not a member of a team assigned to this project.',
      });
    }
  }

  if (!isRoomMember(project, req.userId)) {
    project.roomMembers.push({ user: req.userId });
    await project.save();
  }

  sendSuccess(res, {
    projectId: project._id,
    projectName: project.name,
    slug: project.slug,
    roomCode: project.roomCode,
    memberCount: project.roomMembers.length,
  }, 'You joined the project room');
});

// GET /api/projects/:id/room
exports.getProjectRoom = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) {
    return sendError(res, { statusCode: 404, message: 'Project not found' });
  }

  const project = await Project.findOne({
    _id: projectId,
    company: req.companyId,
  })
    .populate('manager', 'firstName lastName fullName email avatar')
    .populate('roomMembers.user', 'firstName lastName fullName email avatar role');

  if (!project) {
    return sendError(res, { statusCode: 404, message: 'Project not found' });
  }

  if (!isRoomMember(project, req.userId) && !canManageProjectRoom(req, project)) {
    return sendError(res, {
      statusCode: 403,
      message: 'Join this project room before accessing it.',
    });
  }

  sendSuccess(res, {
    project: {
      id: project._id,
      name: project.name,
      slug: project.slug,
      status: project.status,
      progress: project.progress,
      manager: project.manager,
    },
    roomCode: project.roomCode,
    members: project.roomMembers || [],
  }, 'Project room fetched');
});

// POST /api/projects/:id/room/regenerate
exports.regenerateProjectRoomCode = asyncHandler(async (req, res) => {
  const projectId = await resolveProjectId(req.params.id, req.companyId);
  if (!projectId) {
    return sendError(res, { statusCode: 404, message: 'Project not found' });
  }

  const project = await Project.findOne({
    _id: projectId,
    company: req.companyId,
  });

  if (!project) {
    return sendError(res, { statusCode: 404, message: 'Project not found' });
  }

  if (!canManageProjectRoom(req, project)) {
    return sendError(res, {
      statusCode: 403,
      message: 'Only the project manager or company admin can regenerate the room code.',
    });
  }

  project.roomCode = await createUniqueRoomCode();
  project.roomEnabled = true;
  await project.save();

  sendSuccess(res, {
    projectId: project._id,
    roomCode: project.roomCode,
  }, 'Project room code regenerated');
});
