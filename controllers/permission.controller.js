/**
 * @file permission.controller.js
 * @description Controller for viewing and updating custom role-based permission overrides.
 */

'use strict';

const RolePermission = require('../models/RolePermission');
const asyncHandler   = require('../middleware/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES }       = require('../config/constants');

// Default system permissions for each role as a fallback
const DEFAULT_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: {
    canViewFinance: true, canManageFinance: true, canViewInvoices: true, canCreateInvoices: true,
    canViewHR: true, canManageLeaves: true, canManageAttendance: true, canViewPayroll: true,
    canCreateProjects: true, canManageTasks: true, canViewAllProjects: true,
    canViewEmployees: true, canManageEmployees: true,
    canManageAssets: true, canManageInventory: true,
    canViewReports: true, canManageSettings: true, canManageUsers: true, canViewAuditLogs: true
  },
  [ROLES.COMPANY_ADMIN]: {
    canViewFinance: true, canManageFinance: true, canViewInvoices: true, canCreateInvoices: true,
    canViewHR: true, canManageLeaves: true, canManageAttendance: true, canViewPayroll: true,
    canCreateProjects: true, canManageTasks: true, canViewAllProjects: true,
    canViewEmployees: true, canManageEmployees: true,
    canManageAssets: true, canManageInventory: true,
    canViewReports: true, canManageSettings: true, canManageUsers: true, canViewAuditLogs: true
  },
  [ROLES.HR]: {
    canViewFinance: false, canManageFinance: false, canViewInvoices: false, canCreateInvoices: false,
    canViewHR: true, canManageLeaves: true, canManageAttendance: true, canViewPayroll: true,
    canCreateProjects: false, canManageTasks: false, canViewAllProjects: false,
    canViewEmployees: true, canManageEmployees: true,
    canManageAssets: false, canManageInventory: false,
    canViewReports: true, canManageSettings: false, canManageUsers: false, canViewAuditLogs: false
  },
  [ROLES.FINANCE_MANAGER]: {
    canViewFinance: true, canManageFinance: true, canViewInvoices: true, canCreateInvoices: true,
    canViewHR: false, canManageLeaves: false, canManageAttendance: false, canViewPayroll: true,
    canCreateProjects: false, canManageTasks: false, canViewAllProjects: false,
    canViewEmployees: true, canManageEmployees: false,
    canManageAssets: false, canManageInventory: false,
    canViewReports: true, canManageSettings: false, canManageUsers: false, canViewAuditLogs: false
  },
  [ROLES.PROJECT_MANAGER]: {
    canViewFinance: false, canManageFinance: false, canViewInvoices: false, canCreateInvoices: false,
    canViewHR: false, canManageLeaves: false, canManageAttendance: false, canViewPayroll: false,
    canCreateProjects: true, canManageTasks: true, canViewAllProjects: true,
    canViewEmployees: true, canManageEmployees: false,
    canManageAssets: false, canManageInventory: false,
    canViewReports: false, canManageSettings: false, canManageUsers: false, canViewAuditLogs: false
  },
  [ROLES.TEAM_LEAD]: {
    canViewFinance: false, canManageFinance: false, canViewInvoices: false, canCreateInvoices: false,
    canViewHR: false, canManageLeaves: false, canManageAttendance: false, canViewPayroll: false,
    canCreateProjects: false, canManageTasks: true, canViewAllProjects: false,
    canViewEmployees: true, canManageEmployees: false,
    canManageAssets: false, canManageInventory: false,
    canViewReports: false, canManageSettings: false, canManageUsers: false, canViewAuditLogs: false
  },
  [ROLES.EMPLOYEE]: {
    canViewFinance: false, canManageFinance: false, canViewInvoices: false, canCreateInvoices: false,
    canViewHR: false, canManageLeaves: false, canManageAttendance: false, canViewPayroll: false,
    canCreateProjects: false, canManageTasks: false, canViewAllProjects: false,
    canViewEmployees: false, canManageEmployees: false,
    canManageAssets: false, canManageInventory: false,
    canViewReports: false, canManageSettings: false, canManageUsers: false, canViewAuditLogs: false
  }
};

/**
 * GET /api/permissions
 * Fetch all role permission records for current company.
 */
exports.getPermissions = asyncHandler(async (req, res) => {
  const companyId = req.companyId;
  if (!companyId) {
    return sendSuccess(res, DEFAULT_PERMISSIONS, 'Default system permissions returned');
  }

  // Find or initialize permissions for each role
  const roles = Object.values(ROLES).filter(r => r !== ROLES.SUPER_ADMIN);
  const result = {};

  for (const role of roles) {
    let perm = await RolePermission.findOne({ company: companyId, role }).lean();
    if (!perm) {
      // Default to predefined values if not overridden in DB
      result[role] = DEFAULT_PERMISSIONS[role] || DEFAULT_PERMISSIONS[ROLES.EMPLOYEE];
    } else {
      result[role] = perm.permissions;
    }
  }

  sendSuccess(res, result, 'Permissions fetched successfully');
});

/**
 * PUT /api/permissions/:role
 * Update permissions for a specific role.
 */
exports.updatePermissions = asyncHandler(async (req, res) => {
  const { role } = req.params;
  const { permissions } = req.body;
  const companyId = req.companyId;

  if (!companyId) {
    return res.status(400).json({ success: false, message: 'Custom permissions not supported for Super Admin context.' });
  }

  let perm = await RolePermission.findOne({ company: companyId, role });
  if (!perm) {
    perm = new RolePermission({ company: companyId, role });
  }

  // Merge incoming updates
  perm.permissions = {
    ...DEFAULT_PERMISSIONS[role],
    ...perm.permissions,
    ...permissions
  };

  await perm.save();
  sendSuccess(res, perm.permissions, `Permissions for role ${role} updated`);
});

/**
 * POST /api/permissions/reset
 * Reset all roles to system defaults.
 */
exports.resetToDefaults = asyncHandler(async (req, res) => {
  const companyId = req.companyId;
  if (!companyId) {
    return res.status(400).json({ success: false, message: 'Custom permissions not supported.' });
  }

  await RolePermission.deleteMany({ company: companyId });
  sendSuccess(res, DEFAULT_PERMISSIONS, 'Permissions reset to defaults');
});
