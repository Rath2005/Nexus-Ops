const Team = require('../models/Team');
const Workspace = require('../models/Workspace');
const Invitation = require('../models/Invitation');
const crypto = require('crypto');

// =========================
// Create Team
// =========================
exports.createTeam = async (req, res) => {
  try {
    const {
      name,
      description,
      department,
      lead,
      maxUses,
      expiresInDays,
    } = req.body;

    const company = req.companyId;

    const team = await Team.create({
      name,
      description,
      company,
      department,
      lead: lead || req.user._id,
      createdBy: req.user._id,
    });

    const workspace = await Workspace.create({
      name: `${name} Workspace`,
      team: team._id,
      company,
      description: `${name} private workspace`,
    });

    team.workspace = workspace._id;

    const inviteCode =
      'NXS-' + crypto.randomBytes(3).toString('hex').toUpperCase();

    const invitation = await Invitation.create({
      code: inviteCode,
      team: team._id,
      company,
      createdBy: req.user._id,
      expiresAt: new Date(
        Date.now() + (Number(expiresInDays) || 7) * 24 * 60 * 60 * 1000
      ),
      maxUses: Number(maxUses) || 10,
    });

    team.invitation = invitation._id;
    await team.save();

    return res.status(201).json({
      success: true,
      message: 'Team created successfully.',
      team,
      workspace,
      invitation: {
        code: invitation.code,
        expiresAt: invitation.expiresAt,
        maxUses: invitation.maxUses,
      },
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
    const teams = await Team.find({ company: req.companyId })
      .populate('lead', 'firstName lastName email avatar')
      .populate('department', 'name');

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
    const team = await Team.findOne({
      _id: req.params.id,
      company: req.companyId,
    })
      .populate('lead', 'firstName lastName email avatar')
      .populate('members.user', 'firstName lastName email avatar role');

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    return res.status(200).json({
      success: true,
      team,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
