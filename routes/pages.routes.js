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

const User = require('../models/User');
const Project = require('../models/Project');
const InventoryItem = require('../models/InventoryItem');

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
router.get('/', (req, res) => res.redirect('/magazine'));

// ── Magazine Pages (Minimalist Editorial Design) ──────────────────────────────
router.get('/magazine', (req, res) => {
  res.render('magazine/index', {
    layout: 'layouts/editorial',
    title: 'Nexus Ops – Architecture & Operation'
  });
});

router.get('/magazine/dashboard', (req, res) => {
  res.render('magazine/dashboard', {
    layout: 'layouts/editorial',
    title: 'Dashboard – Nexus Ops Minimalist'
  });
});

router.get('/magazine/spaces', (req, res) => {
  res.render('magazine/spaces', {
    layout: 'layouts/editorial',
    title: 'Spaces – Nexus Ops Minimalist'
  });
});

// ── Auth Pages ────────────────────────────────────────────────────────────────
router.get('/auth/login',           setAuthLayout, (req, res) => res.render('auth/login',           { title: 'Sign In – Nexus Ops' }));
router.get('/auth/register',        setAuthLayout, (req, res) => res.render('auth/register',        { title: 'Create Workspace – Nexus Ops' }));
router.get('/auth/forgot-password', setAuthLayout, (req, res) => res.render('auth/forgot-password', { title: 'Forgot Password – Nexus Ops' }));
router.get('/auth/reset-password',  setAuthLayout, (req, res) => {
  const token = req.query.token || '';
  res.render('auth/reset-password', { title: 'Reset Password – Nexus Ops', token });
});

// ── Main App Pages (protected server-side & client-side) ─────────────
router.get('/dashboard',            protectPage, setMainLayout, (req, res) => res.render('dashboard/index',      { title: 'Dashboard – Nexus Ops' }));
router.get('/employees',            protectPage, setMainLayout, (req, res) => res.render('employees/index',      { title: 'Employees – Nexus Ops' }));
router.get('/projects',             protectPage, setMainLayout, (req, res) => res.render('projects/index',       { title: 'Projects – Nexus Ops' }));
router.get('/projects/:projectId/room', protectPage, setMainLayout, (req, res) => res.render('projects/room', {
  title: 'Project Room – Nexus Ops',
  projectId: req.params.projectId,
}));
router.get('/finance',              protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.FINANCE_MANAGER), setMainLayout, (req, res) => res.render('finance/index', { title: 'Finance – Nexus Ops' }));
router.get('/assets',               protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('assets/index',         { title: 'Assets – Nexus Ops' }));
router.get('/inventory',            protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('inventory/index',      { title: 'Inventory – Nexus Ops' }));
router.get('/calendar',             protectPage, setMainLayout, (req, res) => res.render('calendar/index',       { title: 'Calendar – Nexus Ops' }));
router.get('/hr',                   protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.HR), setMainLayout, (req, res) => res.render('hr/index',             { title: 'HR Module – Nexus Ops' }));
router.get('/settings',             protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('settings/index',       { title: 'Settings – Nexus Ops' }));
router.get('/profile',              protectPage, setMainLayout, (req, res) => res.render('profile/index',        { title: 'My Profile – Nexus Ops' }));
router.get('/notifications',        protectPage, setMainLayout, (req, res) => res.render('notifications/index',  { title: 'Notifications – Nexus Ops' }));
router.get('/reports',              protectPage, setMainLayout, (req, res) => res.render('reports/index',        { title: 'Reports – Nexus Ops' }));
router.get('/chat',                 protectPage, setMainLayout, (req, res) => res.render('chat/index',           { title: 'Team Chat – Nexus Ops' }));

// ── Security & Customizations ─────────────────────────────────────────────
router.get('/audit-logs',           protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('audit-logs/index',   { title: 'Security Audit Logs – Nexus Ops' }));
router.get('/permissions',          protectPage, authorizePage(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN), setMainLayout, (req, res) => res.render('permissions/index',  { title: 'Role Permissions – Nexus Ops' }));

// ── Direct Messages ───────────────────────────────────────────────────────
router.get('/dm',                   protectPage, setMainLayout, (req, res) => res.render('dm/index',            { title: 'Direct Messages – Nexus Ops' }));

// ── Hierarchical Page Routes & Slugs ──────────────────────────────────────────
// 1. Project settings: `/:username/:projectSlug/settings`
router.get('/:username/:projectSlug/settings', protectPage, setMainLayout, async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return next();
    }
    const project = await Project.findOne({ slug: req.params.projectSlug, company: user.company });
    if (!project) {
      return next();
    }
    res.render('projects/detail', { 
      title: `${project.name} Settings – Nexus Ops`, 
      project,
      view: 'settings'
    });
  } catch (err) {
    next(err);
  }
});

// 2. Project Detail: `/:username/:projectSlug`
router.get('/:username/:projectSlug', protectPage, setMainLayout, async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return next();
    }
    const project = await Project.findOne({ slug: req.params.projectSlug, company: user.company })
      .populate('manager', 'firstName lastName email avatar')
      .populate({
        path: 'teams',
        populate: {
          path: 'lead',
          select: 'firstName lastName email'
        }
      });
    if (!project) {
      return next();
    }
    res.render('projects/detail', { 
      title: `${project.name} – Nexus Ops`, 
      project 
    });
  } catch (err) {
    next(err);
  }
});

// 3. Employee/User profile: `/:username`
router.get('/:username', protectPage, setMainLayout, async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) {
      return next();
    }
    res.render('employees/detail', { 
      title: `${user.fullName} – Nexus Ops`, 
      targetUser: user 
    });
  } catch (err) {
    next(err);
  }
});

// 4. Inventory item category / item slug: `/inventory/:category/:itemSlug`
router.get('/inventory/:category/:itemSlug', protectPage, setMainLayout, async (req, res, next) => {
  try {
    const item = await InventoryItem.findOne({ 
      category: req.params.category, 
      slug: req.params.itemSlug,
      company: req.companyId
    })
    .populate('preferredVendor', 'name email')
    .populate('branch', 'name');
    
    if (!item) {
      return next();
    }
    res.render('inventory/detail', { 
      title: `${item.name} – Nexus Ops`, 
      item 
    });
  } catch (err) {
    next(err);
  }
});

// ── 404 Page ──────────────────────────────────────────────────────────────────
router.get('*', (req, res) => {
  res.status(404).render('errors/404', {
    layout: 'layouts/auth', // minimal shell for error pages
    title: '404 – Page Not Found',
  });
});

module.exports = router;
