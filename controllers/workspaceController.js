const Workspace = require("../models/Workspace");

// ================================
// Get Workspace By Team
// ================================
exports.getWorkspace = async (req, res) => {
  try {

    const { teamId } = req.params;

    const workspace = await Workspace.findOne({
      team: teamId
    });

    if (!workspace) {
      return res.status(404).json({
        success: false,
        message: "Workspace not found"
      });
    }

    return res.status(200).json({
      success: true,
      workspace
    });

  } catch (error) {

    return res.status(500).json({
      success: false,
      message: error.message
    });

  }
};