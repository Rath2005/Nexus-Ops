const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { ROLES }   = require('../config/constants');
const auditLogController = require('../controllers/auditLog.controller');

router.use(protect);
router.use(authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN));

router.get('/',       auditLogController.getAuditLogs);
router.get('/stats',  auditLogController.getAuditStats);

module.exports = router;
