const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth.middleware');
const c = require('../controllers/notification.controller');

router.use(protect);

router.get('/',                    c.getNotifications);
router.patch('/mark-all-read',     c.markAllAsRead);
router.patch('/:id/read',          c.markAsRead);
router.delete('/:id',              c.deleteNotification);

module.exports = router;
