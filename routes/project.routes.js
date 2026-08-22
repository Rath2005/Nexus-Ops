/**
 * @file project.routes.js
 * @description Project management route definitions.
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { pmAccess, adminOnly } = require('../middleware/role.middleware');
const { uploadAttachments, handleUploadError } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');
const projectController = require('../controllers/project.controller');
const projectValidator = require('../validators/project.validator');

router.use(protect);

// ── Project CRUD ──────────────────────────────────────────────────────────
router.route('/')
  .get(projectController.getAllProjects)
  .post(pmAccess, projectValidator.create, validate, projectController.createProject);

router.route('/:id')
  .get(projectController.getProject)
  .put(pmAccess, projectValidator.update, validate, projectController.updateProject)
  .delete(adminOnly, projectController.deleteProject);

// ── Project Teams ──────────────────────────────────────────────────────────
router.post(
  '/:id/assign-team',
  pmAccess,
  projectController.assignTeamToProject
);

// ── Project Collaboration Rooms ────────────────────────────────────────────
router.post('/join-room', projectController.joinProjectRoom);
router.post('/:id/room', projectController.createProjectRoom);
router.get('/:id/room', projectController.getProjectRoom);
router.post('/:id/room/regenerate', projectController.regenerateProjectRoomCode);

// ── Project Milestones ─────────────────────────────────────────────────────
router.get('/:id/milestones', projectController.getMilestones);
router.post('/:id/milestones', pmAccess, projectController.createMilestone);
router.put('/:id/milestones/:milestoneId', pmAccess, projectController.updateMilestone);

// ── Project Attachments ────────────────────────────────────────────────────
router.post('/:id/attachments', uploadAttachments, handleUploadError, projectController.addAttachment);
router.delete('/:id/attachments/:attachmentId', projectController.deleteAttachment);

// ── Project Statistics ────────────────────────────────────────────────────
router.get('/:id/stats', projectController.getProjectStats);
router.get('/:id/timeline', projectController.getProjectTimeline);

module.exports = router;
