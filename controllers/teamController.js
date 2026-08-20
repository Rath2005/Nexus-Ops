const Team = require("../models/Team");
const Workspace = require("../models/Workspace");
const Invitation = require("../models/Invitation");
const crypto = require("crypto");

// =========================
// Create Team
// =========================
exports.createTeam = async (req, res) => {
  try {
    const {
      name,
      description,
      company,
      department,
      lead,
      maxUses,
      expiresInDays,
    } = req.body;

    // Step 1: Create Team
    const team = await Team.create({
      name,
      description,
      company,
      department,
      lead,
      createdBy: req.user._id,
    });

    // Step 2: Create Workspace
const workspace = await Workspace.create({
  name: `${name} Workspace`,
  team: team._id,
  company: company,
  description: `${name} private workspace`,
});

// Step 3: Connect Workspace to Team
team.workspace = workspace._id;
await team.save();

// Step 4: Generate Invitation Code

const inviteCode =
  "NXS-" +
  crypto.randomBytes(3).toString("hex").toUpperCase();

const invitation = await Invitation.create({
  code: inviteCode,
  team: team._id,
  company: company,
  createdBy: req.user._id,
  expiresAt: new Date(
    Date.now() + (expiresInDays || 7) * 24 * 60 * 60 * 1000
  ),
  maxUses: maxUses || 10,
});

// Step 5: Connect Invitation to Team

team.invitation = invitation._id;

await team.save();

    return res.status(201).json({
    success: true,
    message: "Team created successfully.",
    team,
    workspace,
    invitation,
});

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================================
// Get All Teams
// ================================
exports.getAllTeams = async (req, res) => {
  try {

    const teams = await Team.find()
      .populate("lead", "name email")
      .populate("company", "name")
      .populate("department", "name");

    return res.status(200).json({
      success: true,
      count: teams.length,
      teams,
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message,
    });

  }
};

// ================================
// Get Single Team
// ================================
exports.getTeamById = async (req, res) => {

    try {

        const team = await Team.findById(req.params.id)
            .populate("lead", "name email avatar")
            .populate("members.user", "name email avatar role");

        if (!team) {

            return res.status(404).json({
                success: false,
                message: "Team not found"
            });

        }

        return res.status(200).json({

            success: true,
            team

        });

    } catch (error) {

        return res.status(500).json({

            success: false,
            message: error.message

        });

    }

};