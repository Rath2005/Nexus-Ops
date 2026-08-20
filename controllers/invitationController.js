const Invitation = require("../models/Invitation");
const Team = require("../models/Team");
const User = require("../models/User");

exports.joinTeam = async (req, res) => {
  try {
    const { code } = req.body;

    // Find invitation
    const invitation = await Invitation.findOne({ code });

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: "Invalid invitation code",
      });
    }

    // Check if invitation is active
if (!invitation.isActive) {
    return res.status(400).json({
        success: false,
        message: "Invitation has been deactivated",
    });
}

// Check expiry
if (new Date() > invitation.expiresAt) {
    return res.status(400).json({
        success: false,
        message: "Invitation has expired",
    });
}

// Check maximum uses
if (invitation.currentUses >= invitation.maxUses) {
    return res.status(400).json({
        success: false,
        message: "Invitation usage limit reached",
    });
}

// Find Team
const team = await Team.findById(invitation.team);

if (!team) {
    return res.status(404).json({
        success: false,
        message: "Team not found",
    });
}

// Find Logged-in User
const user = await User.findById(req.user._id);

// Already in a team?
if (user.teamId) {
    return res.status(400).json({
        success: false,
        message: "You are already a member of a team.",
    });
}

// Update User
user.teamId = team._id;
user.workspaceId = team.workspace;

await user.save();

// Add user to Team
team.members.push({
    user: user._id,
});

await team.save();

// Update invitation usage
invitation.currentUses += 1;

await invitation.save();

return res.status(200).json({
    success: true,
    message: "Successfully joined the team.",
});

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};