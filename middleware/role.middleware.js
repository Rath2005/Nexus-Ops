/**
 * @file role.middleware.js
 * @description Role-Based Access Control (RBAC) middleware.
 * Restricts route access based on user roles.
 * Must be used after the protect middleware.
 */

const { sendForbidden } = require('../utils/apiResponse');
const { ROLES } = require('../config/constants');

/**
 * Restrict access to specific roles.
 * @param {...string} roles - Allowed role names.
 * @returns {Function} Express middleware function.
 *
 * @example
 * router.get('/admin', protect, authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), handler);
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendForbidden(res, 'Authentication required');
    }

    if (!roles.includes(req.user.role)) {
      return sendForbidden(
        res,
        `Access denied. Required roles: ${roles.join(', ')}. Your role: ${req.user.role}`
      );
    }

    next();
  };
};

/**
 * Ensure the user belongs to the same company as the resource being accessed.
 * Super Admin bypasses this check.
 * @param {Function} [getResourceCompanyId] - Optional async function to get resource's companyId.
 * @returns {Function} Express middleware function.
 */
const sameCompany = (getResourceCompanyId = null) => {
  return async (req, res, next) => {
    // Super Admin can access all companies
    if (req.user.role === ROLES.SUPER_ADMIN) return next();

    let resourceCompanyId = req.params.companyId || req.body.company;

    // If a custom resolver is provided, use it
    if (getResourceCompanyId) {
      try {
        resourceCompanyId = await getResourceCompanyId(req);
      } catch (err) {
        return next(err);
      }
    }

    if (resourceCompanyId && resourceCompanyId.toString() !== req.companyId) {
      return sendForbidden(res, 'You do not have access to resources from another company');
    }

    next();
  };
};

/**
 * Shorthand: only Super Admins can access.
 */
const superAdminOnly = authorize(ROLES.SUPER_ADMIN);

/**
 * Shorthand: Super Admin and Company Admin can access.
 */
const adminOnly = authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN);

/**
 * Shorthand: HR-level access (HR + admins).
 */
const hrAccess = authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.HR);

/**
 * Shorthand: Finance-level access.
 */
const financeAccess = authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.FINANCE_MANAGER);

/**
 * Shorthand: Project Manager level access.
 */
const pmAccess = authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.PROJECT_MANAGER);

/**
 * Restrict EJS page views to specific roles. Renders custom 403 Forbidden page on access denied.
 */
const authorizePage = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.redirect('/auth/login');
    }

    if (!roles.includes(req.user.role)) {
      res.status(403);
      return res.render('errors/403', {
        layout: 'layouts/auth',
        title: '403 – Access Denied',
      });
    }

    next();
  };
};

module.exports = {
  authorize,
  sameCompany,
  superAdminOnly,
  adminOnly,
  hrAccess,
  financeAccess,
  pmAccess,
  authorizePage,
};
