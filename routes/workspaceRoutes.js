const express = require("express");

const router = express.Router();

const {
    getWorkspace
} = require("../controllers/workspaceController");

const { protect } = require("../middleware/auth");

router.get("/:teamId", protect, getWorkspace);

module.exports = router;