const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { joinTeam } = require('../controllers/invitationController');

router.post('/join', protect, joinTeam);

module.exports = router;
