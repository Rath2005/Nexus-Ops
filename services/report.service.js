/**
 * @file report.service.js
 * @description Operations and Financial data aggregator for PDF and Excel exports.
 */

const Project = require('../models/Project');
const Employee = require('../models/Employee');
const Expense = require('../models/Expense');
const Invoice = require('../models/Invoice');
const Task = require('../models/Task');

/**
 * Gather performance metrics and summary details for a specific project.
 * @param {string} projectId - Target project.
 * @returns {Promise<object>} Compiled project metrics.
 */
const aggregateProjectReport = async (projectId) => {
  const [project, tasks] = await Promise.all([
    Project.findById(projectId).populate('manager', 'firstName lastName').lean(),
    Task.find({ project: projectId }).populate('assignedTo', 'firstName lastName').lean(),
  ]);

  if (!project) throw new Error('Project not found');

  const taskStats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'done').length,
    inProgress: tasks.filter(t => t.status === 'in_progress').length,
    todo: tasks.filter(t => t.status === 'todo').length,
    backlog: tasks.filter(t => t.status === 'backlog').length,
  };

  return {
    project,
    tasks,
    taskStats,
    generatedAt: new Date(),
  };
};

/**
 * Gather financial metrics, invoices, and expenses for a given tenant company.
 * @param {string} companyId - Tenant company.
 * @param {Date} startDate - Start date of the audit window.
 * @param {Date} endDate - End date of the audit window.
 * @returns {Promise<object>} Financial audit dataset.
 */
const aggregateFinanceReport = async (companyId, startDate, endDate) => {
  const filter = {
    company: companyId,
    createdAt: { $gte: startDate, $lte: endDate },
  };

  const [invoices, expenses] = await Promise.all([
    Invoice.find(filter).lean(),
    Expense.find({ ...filter, status: 'approved' }).lean(),
  ]);

  const totalInvoiced = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalPaid = invoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return {
    startDate,
    endDate,
    invoices,
    expenses,
    summary: {
      totalInvoiced,
      totalPaid,
      totalExpenses,
      netCashFlow: totalPaid - totalExpenses,
    },
    generatedAt: new Date(),
  };
};

module.exports = {
  aggregateProjectReport,
  aggregateFinanceReport,
};
