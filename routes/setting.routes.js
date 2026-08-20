const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const settingController = require('../controllers/setting.controller');

router.use(protect);

router.route('/company')
  .get(adminOnly, settingController.getCompanySettings)
  .put(adminOnly, settingController.updateCompanySettings);

router.route('/user')
  .get(settingController.getUserSettings)
  .put(settingController.updateUserSettings);

router.put('/change-password', settingController.changePassword);
router.get('/audit-log', adminOnly, settingController.getAuditLog);

module.exports = router;
