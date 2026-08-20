/**
 * @file task.controller.js
 * @description Full CRUD for tasks with kanban and checklist support.
 */
'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const Task = require('../models/Task');

exports.getAllTasks = asyncHandler(async (req, res) => {
  const { project, status, priority, assignee, page = 1, limit = 20, sort = '-createdAt' } = req.query;
  const filter = { company: req.companyId };
  if (project)  filter.project = project;
  if (status)   filter.status = status;
  if (priority) filter.priority = priority;
  if (assignee) filter.assignee = assignee;

  const { data, meta } = await paginate(Task, filter, {
    page, limit, sort,
    populate: [
      { path: 'assignee', select: 'firstName lastName avatar' },
      { path: 'project', select: 'name' },
    ]
  });
  sendSuccess(res, data, 'Tasks fetched', meta);
});

exports.createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({ ...req.body, company: req.companyId, createdBy: req.userId });
  await task.populate('assignee', 'fullName avatar');
  sendSuccess(res, task, 'Task created', null, 201);
});

exports.getTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId })
    .populate('assignee', 'fullName avatar email')
    .populate('project', 'name')
    .populate('createdBy', 'fullName');
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, task, 'Task fetched');
});

exports.updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { $set: req.body }, { new: true, runValidators: true }
  ).populate('assignee', 'fullName avatar');
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, task, 'Task updated');
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, null, 'Task deleted');
});

exports.updateTaskStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { status, ...(status === 'done' ? { completedAt: new Date() } : {}) },
    { new: true }
  );
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, task, `Task moved to ${status}`);
});

exports.assignTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, company: req.companyId },
    { assignee: req.body.userId }, { new: true }
  ).populate('assignee', 'fullName avatar');
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, task, 'Task assigned');
});

exports.getMyTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ company: req.companyId, assignee: req.userId, status: { $nin: ['done','cancelled'] } })
    .populate('project', 'name')
    .sort({ dueDate: 1, priority: -1 })
    .lean();
  sendSuccess(res, tasks, 'My tasks fetched');
});

// ── Kanban Board API ─────────────────────────────────────────────────────────
exports.getKanbanBoard = asyncHandler(async (req, res) => {
  const filter = { company: req.companyId };
  if (req.params.projectId && req.params.projectId !== 'all') {
    filter.project = req.params.projectId;
  }
  const tasks = await Task.find(filter)
    .populate('assignee', 'fullName avatar')
    .sort('position')
    .lean();
  sendSuccess(res, tasks, 'Kanban board tasks fetched');
});

exports.reorderTasks = asyncHandler(async (req, res) => {
  const { taskId, newStatus, newPosition } = req.body;
  const task = await Task.findOneAndUpdate(
    { _id: taskId, company: req.companyId },
    { status: newStatus, position: newPosition },
    { new: true }
  );
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, task, 'Task reordered');
});

// ── Task Comments ────────────────────────────────────────────────────────────
exports.getTaskComments = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId })
    .populate('comments.author', 'fullName avatar');
  if (!task) return sendError(res, 404, 'Task not found');
  sendSuccess(res, task.comments || [], 'Task comments fetched');
});

exports.addComment = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  task.comments = task.comments || [];
  const comment = { author: req.userId, text: req.body.text, createdAt: new Date() };
  task.comments.push(comment);
  await task.save();
  sendSuccess(res, task.comments, 'Comment added');
});

exports.updateComment = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  const comment = task.comments.id(req.params.commentId);
  if (!comment) return sendError(res, 404, 'Comment not found');
  comment.text = req.body.text;
  await task.save();
  sendSuccess(res, task.comments, 'Comment updated');
});

exports.deleteComment = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  task.comments = task.comments.filter(c => c._id.toString() !== req.params.commentId);
  await task.save();
  sendSuccess(res, null, 'Comment deleted');
});

// ── Task Attachments ─────────────────────────────────────────────────────────
exports.addAttachment = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  const attachment = {
    name: req.body.name || req.file?.originalname || 'Attachment',
    url: req.file ? req.file.path : req.body.url,
    publicId: req.file ? req.file.filename : undefined,
    uploadedBy: req.userId,
    uploadedAt: new Date()
  };
  task.attachments = task.attachments || [];
  task.attachments.push(attachment);
  await task.save();
  sendSuccess(res, task.attachments, 'Attachment added');
});

exports.deleteAttachment = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  task.attachments = (task.attachments || []).filter(
    a => a._id.toString() !== req.params.attachmentId
  );
  await task.save();
  sendSuccess(res, null, 'Attachment deleted');
});

// ── Additional Task Methods ──────────────────────────────────────────────────
exports.toggleChecklistItem = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  const item = task.checklist.id(req.params.itemId);
  if (!item) return sendError(res, 404, 'Checklist item not found');
  item.isCompleted = !item.isCompleted;
  await task.save();
  sendSuccess(res, task, 'Checklist item toggled');
});

exports.toggleWatch = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  task.watchers = task.watchers || [];
  const idx = task.watchers.indexOf(req.userId);
  if (idx !== -1) {
    task.watchers.splice(idx, 1);
  } else {
    task.watchers.push(req.userId);
  }
  await task.save();
  sendSuccess(res, task.watchers, 'Watcher status toggled');
});

exports.logTime = asyncHandler(async (req, res) => {
  const { hours, description } = req.body;
  const task = await Task.findOne({ _id: req.params.id, company: req.companyId });
  if (!task) return sendError(res, 404, 'Task not found');
  task.timeLogs = task.timeLogs || [];
  task.timeLogs.push({ user: req.userId, hours, description, loggedAt: new Date() });
  await task.save();
  sendSuccess(res, task, 'Time logged successfully');
});
