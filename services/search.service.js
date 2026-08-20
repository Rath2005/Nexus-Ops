/**
 * @file search.service.js
 * @description Tenant-scoped search service to query records across collections.
 */

const User = require('../models/User');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Invoice = require('../models/Invoice');
const Asset = require('../models/Asset');

/**
 * Execute tenant-scoped cross-collection search.
 * @param {string} companyId - Tenant company scope.
 * @param {string} query - The search query term.
 * @returns {Promise<object>} Grouped results from matched collections.
 */
const executeGlobalSearch = async (companyId, query) => {
  if (!query) return { users: [], projects: [], tasks: [], invoices: [], assets: [] };

  const regex = new RegExp(query, 'i');

  const [users, projects, tasks, invoices, assets] = await Promise.all([
    // Search users in same company
    User.find({ company: companyId, $or: [{ firstName: regex }, { lastName: regex }, { email: regex }] }).limit(10).lean(),

    // Search projects
    Project.find({ company: companyId, $or: [{ name: regex }, { description: regex }, { code: regex }] }).limit(10).lean(),

    // Search tasks
    Task.find({ company: companyId, $or: [{ title: regex }, { description: regex }] }).limit(10).lean(),

    // Search invoices
    Invoice.find({ company: companyId, $or: [{ invoiceNumber: regex }, { 'client.name': regex }] }).limit(10).lean(),

    // Search assets
    Asset.find({ company: companyId, $or: [{ name: regex }, { assetTag: regex }, { serialNumber: regex }] }).limit(10).lean(),
  ]);

  return {
    users,
    projects,
    tasks,
    invoices,
    assets,
  };
};

module.exports = {
  executeGlobalSearch,
};
