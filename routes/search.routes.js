const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const searchController = require('../controllers/search.controller');

router.use(protect);

router.get('/', searchController.globalSearch);

module.exports = router;
