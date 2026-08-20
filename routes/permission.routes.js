const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');
const { ROLES } = require('../config/constants');
const permissionController = require('../controllers/permission.controller');

router.use(protect);
router.use(authorize(ROLES.SUPER_ADMIN, ROLES.COMPANY_ADMIN));

router.get('/',               permissionController.getPermissions);
router.put('/:role',          permissionController.updatePermissions);
router.post('/reset',         permissionController.resetToDefaults);

module.exports = router;
