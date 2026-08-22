const Invitation = require('../models/Invitation');
const Team = require('../models/Team');
const User = require('../models/User');

exports.joinTeam = async (req, res) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();

    const invitation = await Invitation.findOne({ code });

    if (!invitation) {
      return res.status(404).json({
        success: false,
        message: 'Invalid invitation code',
      });
    }

    if (String(invitation.company) !== String(req.companyId)) {
      return res.status(403).json({
        success: false,
        message: 'This invitation belongs to another company.',
      });
    }

    if (!invitation.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Invitation has been deactivated',
      });
    }

    if (new Date() > invitation.expiresAt) {
      return res.status(400).json({
        success: false,
        message: 'Invitation has expired',
      });
    }

    if (invitation.currentUses >= invitation.maxUses) {
      return res.status(400).json({
        success: false,
        message: 'Invitation usage limit reached',
      });
    }

    const team = await Team.findOne({
      _id: invitation.team,
      company: req.companyId,
      isActive: true,
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated user not found',
      });
    }

    const alreadyMember = team.members.some(
      member => member.user?.toString() === user._id.toString()
    );

    if (!alreadyMember) {
      team.members.push({ user: user._id });
      await team.save();
    }

    user.teamId = team._id;
    user.workspaceId = team.workspace;
    await user.save();

    if (!alreadyMember) {
      invitation.currentUses += 1;
      await invitation.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Successfully joined the team.',
      team: {
        id: team._id,
        name: team.name,
        workspace: team.workspace,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
