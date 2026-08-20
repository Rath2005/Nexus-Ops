const mongoose = require('mongoose');

/**
 * @file RolePermission.js
 * @description Per-company role permission overrides.
 * Allows company admins to customize which capabilities each role has access to.
 */

const PermissionSetSchema = new mongoose.Schema({
  // Finance
  canViewFinance:      { type: Boolean, default: false },
  canManageFinance:    { type: Boolean, default: false },
  canViewInvoices:     { type: Boolean, default: false },
  canCreateInvoices:   { type: Boolean, default: false },
  // HR
  canViewHR:           { type: Boolean, default: false },
  canManageLeaves:     { type: Boolean, default: false },
  canManageAttendance: { type: Boolean, default: false },
  canViewPayroll:      { type: Boolean, default: false },
  // Projects
  canCreateProjects:   { type: Boolean, default: false },
  canManageTasks:      { type: Boolean, default: false },
  canViewAllProjects:  { type: Boolean, default: false },
  // People
  canViewEmployees:    { type: Boolean, default: false },
  canManageEmployees:  { type: Boolean, default: false },
  // Assets & Inventory
  canManageAssets:     { type: Boolean, default: false },
  canManageInventory:  { type: Boolean, default: false },
  // Admin
  canViewReports:      { type: Boolean, default: false },
  canManageSettings:   { type: Boolean, default: false },
  canManageUsers:      { type: Boolean, default: false },
  canViewAuditLogs:    { type: Boolean, default: false },
}, { _id: false });

const RolePermissionSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: true,
      enum: ['company_admin', 'hr', 'finance_manager', 'project_manager', 'team_lead', 'employee'],
    },
    permissions: { type: PermissionSetSchema, default: () => ({}) },
  },
  { timestamps: true }
);

RolePermissionSchema.index({ company: 1, role: 1 }, { unique: true });

module.exports = mongoose.model('RolePermission', RolePermissionSchema);
