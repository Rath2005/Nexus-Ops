/**
 * @file pages.routes.js
 * @description Server-side page routes that render EJS views.
 *              All API-level data fetching is done client-side via the /api endpoints.
 *              This router exclusively handles GET requests for page navigation.
 */

'use strict';

const express = require('express');
const router  = express.Router();
const { protectPage } = require('../middleware/auth.middleware');
const { authorizePage } = require('../middleware/role.middleware');
const { ROLES } = require('../config/constants');

// ── Layout Selector Middleware ────────────────────────────────────────────────
// Auth pages use the 'auth' layout; all other pages use 'main'.
function setAuthLayout(req, res, next) {
  res.locals.layout = 'layouts/auth';
  next();
}

function setMainLayout(req, res, next) {
  res.locals.layout = 'layouts/main';
  next();
}

// ── Redirect Root ─────────────────────────────────────────────────────────────
router.get('/', (req, res) => res.redirect('/auth/login'));

// ── Auth Pages ────────────────────────────────────────────────────────────────
router.get('/auth/login',           setAuthLayout, (req, res) => res.render('auth/login',           { title: 'Sign In – OpsPilot' }));
router.get('/auth/register',        setAuthLayout, (req, res) => res.render('auth/register',        { title: 'Create Workspace – OpsPilot' }));
router.get('/auth/forgot-password', setAuthLayout, (req, res) => res.render('auth/forgot-password', { title: 'Forgot Password – OpsPilot' }));
router.get('/auth/reset-password',  setAuthLayout, (req, res) => {
  const token = req.query.token || '';
  res.render('auth/reset-password', { title: 'Reset Password – OpsPilot', token });
});

// ── Main App Pages (protected server-side & client-side) ─────────────
router.get('/dashboard',            protectPage, setMainLayout, (req, res) => res.render('dashboard/index',      { title: 'Dashboard – OpsPilot' }));
router.get('/employees',            protectPage, setMainLayout, (req, res) => res.render('employees/index',      { title: 'Employees – OpsPilot' }));
router.get('/employees/:id',        protectPage, setMainLayout, (req, res) => res.render('employees/detail',     { title: 'Employee Detail – OpsPilot' }));
router.get('/projects',             protectPage, setMainLayout, (req, res) => res.render('projects/index',       { title: 'Projects – OpsPilot' }));
router.get('/projects/:id',         protectPage, setMainLayout, (req, res) => res.render('projects/detail',      { title: 'Project Detail – OpsPilot' }));
router.get('/finance',              protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.FINANCE_MANAGER), setMainLayout, (req, res) => res.render('finance/index', { title: 'Finance – OpsPilot' }));
router.get('/assets',               protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('assets/index',         { title: 'Assets – OpsPilot' }));
router.get('/inventory',            protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('inventory/index',      { title: 'Inventory – OpsPilot' }));
router.get('/calendar',             protectPage, setMainLayout, (req, res) => res.render('calendar/index',       { title: 'Calendar – OpsPilot' }));
router.get('/hr',                   protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.HR), setMainLayout, (req, res) => res.render('hr/index',             { title: 'HR Module – OpsPilot' }));
router.get('/settings',             protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('settings/index',       { title: 'Settings – OpsPilot' }));
router.get('/profile',              protectPage, setMainLayout, (req, res) => res.render('profile/index',        { title: 'My Profile – OpsPilot' }));
router.get('/notifications',        protectPage, setMainLayout, (req, res) => res.render('notifications/index',  { title: 'Notifications – OpsPilot' }));
router.get('/reports',              protectPage, setMainLayout, (req, res) => res.render('reports/index',        { title: 'Reports – OpsPilot' }));
router.get('/chat',                 protectPage, setMainLayout, (req, res) => res.render('chat/index',           { title: 'Team Chat – OpsPilot' }));

// ── Security & Customizations ─────────────────────────────────────────────
router.get('/audit-logs',           protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('audit-logs/index',   { title: 'Security Audit Logs – OpsPilot' }));
router.get('/permissions',          protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('permissions/index',  { title: 'Role Permissions – OpsPilot' }));

// ── Direct Messages ───────────────────────────────────────────────────────
router.get('/dm',                   protectPage, setMainLayout, (req, res) => res.render('dm/index',            { title: 'Direct Messages – OpsPilot' }));

// ── 404 Page ──────────────────────────────────────────────────────────────────
router.get('*', (req, res) => {
  res.status(404).render('errors/404', {
    layout: 'layouts/auth', // minimal shell for error pages
    title: '404 – Page Not Found',
  });
});

module.exports = router;
