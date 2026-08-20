/**
 * @file dashboard.controller.js
 * @description Aggregates KPI metrics, chart data, and activity feeds
 *              for the OpsPilot dashboard. Scoped by user role and req.companyId.
 */

'use strict';

const asyncHandler = require('../middleware/asyncHandler');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// Models
const Employee       = require('../models/Employee');
const Project        = require('../models/Project');
const Task           = require('../models/Task');
const Invoice        = require('../models/Invoice');
const Expense        = require('../models/Expense');
const Asset          = require('../models/Asset');
const InventoryItem  = require('../models/InventoryItem');
const Leave          = require('../models/Leave');
const Attendance     = require('../models/Attendance');
const Notification   = require('../models/Notification');

// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/dashboard/kpis
 * Returns high-level company KPI metrics filtered by role.
 */
const getKPIs = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const role = req.user.role;
  const now  = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth   = new Date(now.getFullYear(), now.getMonth(), 0);

  // Define access flags based on Enterprise RBAC requirements
  const canAccessFinance = ['super_admin', 'company_admin', 'finance_manager'].includes(role);
  const canAccessHR = ['super_admin', 'company_admin', 'hr'].includes(role);
  const canAccessProjects = ['super_admin', 'company_admin', 'project_manager', 'team_lead', 'employee'].includes(role);

  const promises = [];
  const keys = [];

  if (canAccessHR) {
    promises.push(Employee.countDocuments({ company: cid, status: 'active' }));
    keys.push('employees');

    promises.push(Leave.countDocuments({ company: cid, status: 'pending' }));
    keys.push('pendingLeaves');

    promises.push(Attendance.countDocuments({
      company: cid,
      date: { $gte: new Date(now.setHours(0,0,0,0)) },
      status: 'present',
    }));
    keys.push('presentToday');
  }

  if (canAccessProjects) {
    if (role === 'employee') {
      promises.push(Project.countDocuments({ company: cid, team: req.userId }));
      keys.push('activeProjects');

      promises.push(Task.countDocuments({ company: cid, assignee: req.userId, status: { $in: ['todo', 'in_progress'] } }));
      keys.push('openTasks');

      promises.push(Task.countDocuments({ company: cid, assignee: req.userId, dueDate: { $lt: new Date() }, status: { $nin: ['done', 'cancelled'] } }));
      keys.push('overdueTasks');
    } else {
      promises.push(Project.countDocuments({ company: cid, status: { $in: ['active', 'in_progress'] } }));
      keys.push('activeProjects');

      promises.push(Task.countDocuments({ company: cid, status: { $in: ['todo', 'in_progress'] } }));
      keys.push('openTasks');

      promises.push(Task.countDocuments({ company: cid, dueDate: { $lt: new Date() }, status: { $nin: ['done', 'cancelled'] } }));
      keys.push('overdueTasks');
    }
  }

  if (canAccessFinance) {
    promises.push(Invoice.aggregate([
      { $match: { company: cid, status: 'paid', paidDate: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]));
    keys.push('monthInvoices');

    promises.push(Invoice.aggregate([
      { $match: { company: cid, status: 'paid', paidDate: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]));
    keys.push('lastMonthInvoices');

    promises.push(Expense.aggregate([
      { $match: { company: cid, date: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]));
    keys.push('monthExpenses');

    promises.push(Asset.countDocuments({ company: cid }));
    keys.push('totalAssets');

    promises.push(InventoryItem.countDocuments({ company: cid, $expr: { $lte: ['$quantity', '$reorderLevel'] } }));
    keys.push('lowStock');
  }

  const results = await Promise.all(promises);
  const dataMap = {};
  keys.forEach((key, idx) => {
    dataMap[key] = results[idx];
  });

  const responseKPIs = {};

  if (canAccessHR) {
    responseKPIs.employees = { value: dataMap.employees || 0, label: 'Active Employees' };
    responseKPIs.pendingLeaves = { value: dataMap.pendingLeaves || 0, label: 'Pending Leave Requests' };
    responseKPIs.presentToday = { value: dataMap.presentToday || 0, label: 'Present Today' };
  }

  if (canAccessProjects) {
    responseKPIs.activeProjects = { value: dataMap.activeProjects || 0, label: 'Active Projects' };
    responseKPIs.openTasks = { value: dataMap.openTasks || 0, label: 'Open Tasks' };
    responseKPIs.overdueTasks = { value: dataMap.overdueTasks || 0, label: 'Overdue Tasks' };
  }

  if (canAccessFinance) {
    const revenue = dataMap.monthInvoices?.[0]?.total || 0;
    const lastRevenue = dataMap.lastMonthInvoices?.[0]?.total || 0;
    const expenses = dataMap.monthExpenses?.[0]?.total || 0;
    const profit = revenue - expenses;
    const revenueGrowth = lastRevenue > 0 ? (((revenue - lastRevenue) / lastRevenue) * 100).toFixed(1) : null;

    responseKPIs.revenue = { value: revenue, label: 'Revenue This Month', growth: revenueGrowth };
    responseKPIs.expenses = { value: expenses, label: 'Expenses This Month' };
    responseKPIs.profit = { value: profit, label: 'Net Profit' };
    responseKPIs.totalAssets = { value: dataMap.totalAssets || 0, label: 'Company Assets' };
    responseKPIs.lowStock = { value: dataMap.lowStock || 0, label: 'Low Stock Alerts' };
  }

  sendSuccess(res, responseKPIs, 'KPIs fetched');
});

// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/dashboard/charts
 * Returns datasets for dashboard charts filtered by role access.
 */
const getChartData = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const role = req.user.role;
  const now  = new Date();

  // Last 6 months labels
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ label: d.toLocaleString('default', { month: 'short', year: '2-digit' }), start: d, end: new Date(d.getFullYear(), d.getMonth() + 1, 0) });
  }

  const responseCharts = {};

  const canAccessFinance = ['super_admin', 'company_admin', 'finance_manager'].includes(role);
  const canAccessHR = ['super_admin', 'company_admin', 'hr'].includes(role);
  const canAccessProjects = ['super_admin', 'company_admin', 'project_manager', 'team_lead', 'employee'].includes(role);

  // 1. Finance Charts
  if (canAccessFinance) {
    const revenueByMonth = await Promise.all(
      months.map(m =>
        Invoice.aggregate([
          { $match: { company: cid, status: 'paid', paidDate: { $gte: m.start, $lte: m.end } } },
          { $group: { _id: null, total: { $sum: '$totalAmount' } } },
        ]).then(r => r[0]?.total || 0)
      )
    );

    const expenseByMonth = await Promise.all(
      months.map(m =>
        Expense.aggregate([
          { $match: { company: cid, date: { $gte: m.start, $lte: m.end } } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]).then(r => r[0]?.total || 0)
      )
    );

    const expByCatRaw = await Expense.aggregate([
      { $match: { company: cid } },
      { $group: { _id: '$category', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
      { $limit: 6 },
    ]);

    responseCharts.revenueChart = {
      labels:   months.map(m => m.label),
      revenue:  revenueByMonth,
      expenses: expenseByMonth,
      profit:   revenueByMonth.map((r, i) => r - expenseByMonth[i]),
    };

    responseCharts.expenseCategoryChart = {
      labels: expByCatRaw.map(e => e._id || 'Other'),
      data:   expByCatRaw.map(e => e.total),
    };
  }

  // 2. HR Charts
  if (canAccessHR) {
    const deptDistRaw = await Employee.aggregate([
      { $match: { company: cid, status: 'active' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]);

    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7.push({
        label: d.toLocaleDateString('default', { weekday: 'short' }),
        date: new Date(d.setHours(0,0,0,0)),
      });
    }

    const attendanceLast7 = await Promise.all(
      last7.map(d =>
        Attendance.aggregate([
          { $match: { company: cid, date: { $gte: d.date, $lt: new Date(d.date.getTime() + 86400000) } } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]).then(r => {
          const map = {};
          r.forEach(x => { map[x._id] = x.count; });
          return { present: map.present || 0, absent: map.absent || 0, late: map.late || 0 };
        })
      )
    );

    responseCharts.deptChart = {
      labels: deptDistRaw.map(d => d._id || 'Unassigned'),
      data:   deptDistRaw.map(d => d.count),
    };

    responseCharts.attendanceChart = {
      labels:  last7.map(d => d.label),
      present: attendanceLast7.map(d => d.present),
      absent:  attendanceLast7.map(d => d.absent),
      late:    attendanceLast7.map(d => d.late),
    };
  }

  // 3. Project / Task Charts
  if (canAccessProjects) {
    const projectFilter = { company: cid };
    if (role === 'employee') {
      projectFilter.team = req.userId;
    }
    const projectStatusRaw = await Project.aggregate([
      { $match: projectFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const projectStatus = projectStatusRaw.reduce((acc, p) => {
      acc[p._id] = p.count;
      return acc;
    }, {});

    const taskCompletedByMonth = await Promise.all(
      months.map(m => {
        const tFilter = { company: cid, status: 'done', updatedAt: { $gte: m.start, $lte: m.end } };
        if (role === 'employee') {
          tFilter.assignee = req.userId;
        }
        return Task.countDocuments(tFilter);
      })
    );

    responseCharts.projectStatusChart = {
      labels: Object.keys(projectStatus).map(s => s.replace(/_/g, ' ')),
      data:   Object.values(projectStatus),
    };

    responseCharts.taskChart = {
      labels:    months.map(m => m.label),
      completed: taskCompletedByMonth,
    };
  }

  sendSuccess(res, responseCharts, 'Chart data fetched');
});

// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/dashboard/recent-activity
 * Returns a unified activity feed scoped by role permissions.
 */
const getRecentActivity = asyncHandler(async (req, res) => {
  const cid   = req.companyId;
  const role  = req.user.role;
  const limit = parseInt(req.query.limit) || 15;

  const responseFeed = [];

  const canAccessFinance = ['super_admin', 'company_admin', 'finance_manager'].includes(role);
  const canAccessHR = ['super_admin', 'company_admin', 'hr'].includes(role);

  // 1. Projects
  const projectFilter = { company: cid };
  if (role === 'employee') {
    projectFilter.team = req.userId;
  }
  const recentProjects = await Project.find(projectFilter).sort({ updatedAt: -1 }).limit(3).select('name status updatedAt');
  responseFeed.push(...recentProjects.map(p => ({
    type: 'project', icon: 'bi-kanban', color: 'primary',
    text: `Project <strong>${p.name}</strong> updated to <em>${p.status.replace(/_/g,' ')}</em>`,
    time: p.updatedAt,
  })));

  // 2. Tasks
  const taskFilter = { company: cid };
  if (role === 'employee') {
    taskFilter.assignee = req.userId;
  }
  const recentTasks = await Task.find(taskFilter).sort({ updatedAt: -1 }).limit(4)
    .select('title status priority updatedAt')
    .populate('assignee', 'fullName');
  responseFeed.push(...recentTasks.map(t => ({
    type: 'task', icon: 'bi-check2-square', color: 'success',
    text: `Task <strong>${t.title}</strong> marked as <em>${t.status.replace(/_/g,' ')}</em>`,
    time: t.updatedAt,
  })));

  // 3. Invoices (Admins and Finance only)
  if (canAccessFinance) {
    const recentInvoices = await Invoice.find({ company: cid }).sort({ createdAt: -1 }).limit(3)
      .select('invoiceNumber totalAmount status createdAt client');
    responseFeed.push(...recentInvoices.map(i => ({
      type: 'invoice', icon: 'bi-receipt', color: 'warning',
      text: `Invoice <strong>#${i.invoiceNumber}</strong> — $${(i.totalAmount||0).toLocaleString()} <em>${i.status}</em>`,
      time: i.createdAt,
    })));
  }

  // 4. Leaves (Admins and HR see all; Employee sees own leaves)
  const leaveFilter = { company: cid };
  if (role === 'employee') {
    const emp = await Employee.findOne({ user: req.userId, company: cid });
    if (emp) leaveFilter.employee = emp._id;
  }
  if (canAccessHR || role === 'employee') {
    const recentLeaves = await Leave.find(leaveFilter).sort({ createdAt: -1 }).limit(3)
      .select('leaveType status createdAt')
      .populate('employee', 'fullName');
    responseFeed.push(...recentLeaves.map(l => ({
      type: 'leave', icon: 'bi-calendar-x', color: 'info',
      text: role === 'employee' ? `Your ${l.leaveType} leave request is <em>${l.status}</em>` : `<strong>${l.employee?.fullName || 'Employee'}</strong> requested ${l.leaveType} leave`,
      time: l.createdAt,
    })));
  }

  // 5. New Hires (Admins and HR only)
  if (canAccessHR) {
    const recentEmployees = await Employee.find({ company: cid }).sort({ createdAt: -1 }).limit(2)
      .select('fullName department createdAt');
    responseFeed.push(...recentEmployees.map(e => ({
      type: 'employee', icon: 'bi-person-plus-fill', color: 'secondary',
      text: `New employee <strong>${e.fullName}</strong> joined ${e.department || 'the team'}`,
      time: e.createdAt,
    })));
  }

  const feed = responseFeed
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, limit);

  sendSuccess(res, { feed }, 'Activity feed fetched');
});

// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/dashboard/upcoming-deadlines
 * Tasks and projects due in the next 7 days, scoped by role.
 */
const getUpcomingDeadlines = asyncHandler(async (req, res) => {
  const cid  = req.companyId;
  const role = req.user.role;
  const now  = new Date();
  const in7d = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const tFilter = { company: cid, dueDate: { $gte: now, $lte: in7d }, status: { $nin: ['done', 'cancelled'] } };
  const pFilter = { company: cid, endDate: { $gte: now, $lte: in7d }, status: { $nin: ['completed', 'cancelled'] } };

  if (role === 'employee') {
    tFilter.assignee = req.userId;
    pFilter.team = req.userId;
  }

  const [tasks, projects] = await Promise.all([
    Task.find(tFilter)
      .sort({ dueDate: 1 })
      .limit(8)
      .select('title dueDate priority status')
      .populate('assignee', 'fullName avatar'),

    Project.find(pFilter)
      .sort({ endDate: 1 })
      .limit(4)
      .select('name endDate status'),
  ]);

  sendSuccess(res, { tasks, projects }, 'Upcoming deadlines fetched');
});

// ─────────────────────────────────────────────────────────────────────────────

/**
 * GET /api/dashboard/quick-stats
 * Scoped quick summary numbers.
 */
const getQuickStats = asyncHandler(async (req, res) => {
  const cid = req.companyId;
  const role = req.user.role;
  const now = new Date();

  const promises = [
    Notification.countDocuments({ recipient: req.userId, isRead: false }),
  ];
  const keys = ['unreadNotifs'];

  // Tasks due today
  const tFilter = {
    company: cid,
    dueDate: { $gte: new Date(now.setHours(0,0,0,0)), $lt: new Date(now.setHours(23,59,59,999)) },
    status: { $nin: ['done', 'cancelled'] },
  };
  if (role === 'employee') {
    tFilter.assignee = req.userId;
  }
  promises.push(Task.countDocuments(tFilter));
  keys.push('tasksDueToday');

  // Invoices overdue (Admins and Finance only)
  if (['super_admin', 'company_admin', 'finance_manager'].includes(role)) {
    promises.push(Invoice.countDocuments({
      company: cid,
      status: 'sent',
      dueDate: { $lt: new Date() },
    }));
    keys.push('invoicesOverdue');
  }

  const results = await Promise.all(promises);
  const data = {};
  keys.forEach((key, idx) => {
    data[key] = results[idx];
  });

  sendSuccess(res, data, 'Quick stats fetched');
});

// ─────────────────────────────────────────────────────────────────────────────

module.exports = { getKPIs, getChartData, getRecentActivity, getUpcomingDeadlines, getQuickStats };
