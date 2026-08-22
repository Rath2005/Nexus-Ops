const express = require("express");

const router = express.Router();

const {
    createTeam,
    getAllTeams,
    getTeamById
} = require("../controllers/teamController");



const { protect } = require("../middleware/auth.middleware");

router.post("/create", protect, createTeam);
router.get("/", protect, getAllTeams);

router.get("/:id", protect, getTeamById);



module.exports = router;