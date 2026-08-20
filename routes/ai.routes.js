const express    = require('express');
const router     = express.Router();
const { protect } = require('../middleware/auth.middleware');
const aiController = require('../controllers/ai.controller');

router.use(protect);

router.get('/weekly-summary',    aiController.generateWeeklySummary);
router.post('/summarize-chat',   aiController.summarizeChat);
router.get('/task-suggestions',  aiController.getTaskSuggestions);
router.post('/hr-assistant',     aiController.hrChatbot);

module.exports = router;
