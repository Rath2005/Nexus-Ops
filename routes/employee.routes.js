/**
 * @file employee.routes.js
 * @description Employee management route definitions.
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { hrAccess, adminOnly } = require('../middleware/role.middleware');
const { uploadDocument, uploadAvatar, handleUploadError } = require('../middleware/upload.middleware');
const validate = require('../middleware/validate.middleware');
const employeeController = require('../controllers/employee.controller');
const employeeValidator = require('../validators/employee.validator');

router.use(protect);

router.route('/')
  .get(hrAccess, employeeController.getAllEmployees)
  .post(hrAccess, employeeValidator.create, validate, employeeController.createEmployee);

router.get('/my-profile', employeeController.getMyProfile);
router.put('/my-profile/avatar', uploadAvatar, handleUploadError, employeeController.updateAvatar);
router.get('/directory', employeeController.getDirectory);

router.route('/:id')
  .get(employeeController.getEmployee)
  .put(hrAccess, employeeValidator.update, validate, employeeController.updateEmployee)
  .delete(adminOnly, employeeController.deleteEmployee);

router.put('/:id/status', hrAccess, employeeController.updateEmployeeStatus);
router.post('/:id/documents', uploadDocument, handleUploadError, employeeController.addDocument);
router.delete('/:id/documents/:docId', hrAccess, employeeController.deleteDocument);
router.get('/:id/leave-balance', employeeController.getLeaveBalance);
router.get('/:id/attendance-summary', employeeController.getAttendanceSummary);
router.get('/:id/qr-code', employeeController.getQRCode);

module.exports = router;
