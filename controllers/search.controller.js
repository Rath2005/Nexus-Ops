/**
 * @file search.controller.js
 * @description Global search across Employees, Projects, and Tasks with multi-tenant scoping.
 */

'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

// Models
const Employee = require('../models/Employee');
const User     = require('../models/User');
const Project  = require('../models/Project');
const Task     = require('../models/Task');

/**
 * GET /api/search
 * Searches across multiple models and aggregates the results.
 */
const globalSearch = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const cid = req.companyId;

  if (!q || q.trim() === '') {
    return sendSuccess(res, [], 'Empty query');
  }

  const searchRegex = new RegExp(q, 'i');

  // Find users first to associate with employees
  const matchedUsers = await User.find({
    company: cid,
    $or: [
      { fullName: searchRegex },
      { email: searchRegex }
    ]
  }).select('_id');

  const userIds = matchedUsers.map(u => u._id);

  // Search DB collections concurrently
  const [employees, projects, tasks] = await Promise.all([
    Employee.find({
      company: cid,
      $or: [
        { user: { $in: userIds } },
        { designation: searchRegex },
        { employeeId: searchRegex }
      ]
    })
      .populate('user', 'fullName email avatar')
      .limit(5)
      .lean(),

    Project.find({
      company: cid,
      $or: [
        { name: searchRegex },
        { description: searchRegex }
      ]
    })
      .limit(5)
      .lean(),

    Task.find({
      company: cid,
      $or: [
        { title: searchRegex },
        { description: searchRegex }
      ]
    })
      .limit(5)
      .lean()
  ]);

  // Format matches into unified items for the topbar search dropdown
  const results = [
    ...employees.map(e => ({
      id: e._id,
      title: e.user?.fullName || 'Employee',
      subtitle: `${e.designation} (${e.employeeId})`,
      category: 'Employee',
      url: `/employees`, // Redirects to roster
      icon: 'bi-person-fill'
    })),
    ...projects.map(p => ({
      id: p._id,
      title: p.name,
      subtitle: `Status: ${p.status} · Progress: ${p.progress || 0}%`,
      category: 'Project',
      url: `/projects`, // Redirects to board
      icon: 'bi-kanban'
    })),
    ...tasks.map(t => ({
      id: t._id,
      title: t.title,
      subtitle: `Task · Priority: ${t.priority} · Status: ${t.status}`,
      category: 'Task',
      url: `/projects`, // Redirects to kanban board where tasks live
      icon: 'bi-check2-square'
    }))
  ];

  sendSuccess(res, results, 'Search results aggregated');
});

module.exports = { globalSearch };
