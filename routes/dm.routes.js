const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth.middleware');
const dmController = require('../controllers/dm.controller');

router.use(protect);

router.get('/conversations',               dmController.getConversations);
router.post('/conversations',              dmController.getOrCreateConversation);
router.get('/conversations/:id/messages',  dmController.getMessages);
router.post('/conversations/:id/messages', dmController.sendMessage);
router.post('/messages/:id/reactions',     dmController.toggleReaction);

module.exports = router;
