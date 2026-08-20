const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { ROLES } = require('../config/constants');
const { uploadAttachments, handleUploadError } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');
const taskController = require('../controllers/task.controller');
const taskValidator = require('../validators/task.validator');

router.use(protect);

router.route('/')
  .get(taskController.getAllTasks)
  .post(authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.PROJECT_MANAGER, ROLES.TEAM_LEAD), taskValidator.create, validate, taskController.createTask);

router.get('/board/:projectId', taskController.getKanbanBoard);
router.put('/reorder', taskController.reorderTasks);

router.route('/:id')
  .get(taskController.getTask)
  .put(authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.PROJECT_MANAGER, ROLES.TEAM_LEAD), taskValidator.update, validate, taskController.updateTask)
  .delete(authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.PROJECT_MANAGER, ROLES.TEAM_LEAD), taskController.deleteTask);

router.put('/:id/status', taskController.updateTaskStatus);
router.put('/:id/assign', authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN, ROLES.PROJECT_MANAGER, ROLES.TEAM_LEAD), taskController.assignTask);
router.get('/:id/comments', taskController.getTaskComments);
router.post('/:id/comments', taskController.addComment);
router.put('/:id/comments/:commentId', taskController.updateComment);
router.delete('/:id/comments/:commentId', taskController.deleteComment);
router.post('/:id/attachments', uploadAttachments, handleUploadError, taskController.addAttachment);
router.delete('/:id/attachments/:attachmentId', taskController.deleteAttachment);
router.put('/:id/checklist/:itemId', taskController.toggleChecklistItem);
router.post('/:id/watch', taskController.toggleWatch);
router.post('/:id/log-time', taskController.logTime);

module.exports = router;
