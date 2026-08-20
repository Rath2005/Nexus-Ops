/**
 * @file ai.controller.js
 * @description Google Gemini AI integration controllers.
 */

'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const {
  generateWeeklySummary: aiSummary,
  summarizeChatConversation,
  suggestTaskPriorities,
  hrAssistantChat,
} = require('../services/ai.service');

const Employee    = require('../models/Employee');
const Project     = require('../models/Project');
const Task        = require('../models/Task');
const Invoice     = require('../models/Invoice');
const Expense     = require('../models/Expense');
const Leave       = require('../models/Leave');
const ChatMessage = require('../models/ChatMessage');
const Company     = require('../models/Company');

// ─────────────────────────────────────────────────────────────────────────────
// 1. Weekly Business Summary
// ─────────────────────────────────────────────────────────────────────────────
const generateWeeklySummary = asyncHandler(async (req, res) => {
  const cid     = req.companyId;
  const now     = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [totalEmployees, activeProjects, tasksCompleted, tasksOverdue, revenue, expenses, pendingLeaves] =
    await Promise.all([
      Employee.countDocuments({ company: cid, status: 'active' }),
      Project.countDocuments({ company: cid, status: { $in: ['active', 'in_progress'] } }),
      Task.countDocuments({ company: cid, status: 'done', updatedAt: { $gte: weekAgo } }),
      Task.countDocuments({ company: cid, status: { $nin: ['done','cancelled'] }, dueDate: { $lt: now } }),
      Invoice.aggregate([
        { $match: { company: cid, status: 'paid', paidDate: { $gte: weekAgo } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]).then(r => r[0]?.total || 0),
      Expense.aggregate([
        { $match: { company: cid, date: { $gte: weekAgo } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]).then(r => r[0]?.total || 0),
      Leave.countDocuments({ company: cid, status: 'pending' }),
    ]);

  const context = {
    period: `${weekAgo.toDateString()} – ${now.toDateString()}`,
    totalEmployees, activeProjects, tasksCompleted, tasksOverdue,
    revenue, expenses, profit: revenue - expenses, pendingLeaves,
  };

  const summary = await aiSummary(context);
  sendSuccess(res, { summary, context, generatedAt: new Date().toISOString() }, 'AI summary generated');
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Chat Meeting Summarizer
// ─────────────────────────────────────────────────────────────────────────────
const summarizeChat = asyncHandler(async (req, res) => {
  const companyScope = req.companyId || 'global';
  const messages = await ChatMessage.find({ company: companyScope })
    .populate('sender', 'fullName')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  if (messages.length === 0) {
    return sendSuccess(res, { summary: '<p class="text-muted">No messages to summarize yet.</p>', messageCount: 0 }, 'No messages');
  }

  const summary = await summarizeChatConversation(messages.reverse());
  sendSuccess(res, { summary, messageCount: messages.length, generatedAt: new Date().toISOString() }, 'Chat summarized');
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Smart Task Suggestions
// ─────────────────────────────────────────────────────────────────────────────
const getTaskSuggestions = asyncHandler(async (req, res) => {
  const tasks = await Task.find({
    company: req.companyId,
    assignedTo: req.userId,
    status: { $nin: ['done', 'cancelled'] },
  })
    .populate('project', 'name')
    .sort({ dueDate: 1, priority: 1 })
    .limit(15)
    .lean();

  if (tasks.length === 0) {
    return sendSuccess(res, { suggestions: '<p class="text-muted small">No active tasks assigned to you.</p>', taskCount: 0 }, 'No tasks');
  }

  const suggestions = await suggestTaskPriorities(tasks);
  sendSuccess(res, { suggestions, taskCount: tasks.length, generatedAt: new Date().toISOString() }, 'Task suggestions generated');
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. HR Assistant Chatbot
// ─────────────────────────────────────────────────────────────────────────────
const hrChatbot = asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question || !question.trim()) {
    return res.status(400).json({ success: false, message: 'Question is required' });
  }

  let companyContext = {};
  if (req.companyId) {
    const company = await Company.findById(req.companyId).lean();
    if (company) {
      companyContext = {
        companyName: company.name,
        leavePolicy: company.settings?.leavePolicy || 'standard 20 days annual leave',
        roles: ['Employee', 'HR', 'Finance Manager', 'Project Manager', 'Team Lead', 'Company Admin'],
      };
    }
  }

  const answer = await hrAssistantChat(question.trim(), companyContext);
  sendSuccess(res, { answer, question: question.trim(), generatedAt: new Date().toISOString() }, 'HR assistant response');
});

module.exports = { generateWeeklySummary, summarizeChat, getTaskSuggestions, hrChatbot };
