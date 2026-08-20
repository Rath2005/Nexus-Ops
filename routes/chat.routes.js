const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { uploadDocument, handleUploadError } = require('../middleware/upload.middleware');
const chatController = require('../controllers/chat.controller');

router.use(protect);

router.post('/upload', uploadDocument, handleUploadError, chatController.uploadFile);

router.route('/')
  .get(chatController.getMessages)
  .post(chatController.sendMessage);

router.post('/:id/reactions', chatController.toggleReaction);
router.post('/:id/read',      chatController.markRead);

module.exports = router;
