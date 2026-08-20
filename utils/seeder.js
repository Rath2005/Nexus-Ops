/**
 * @file seeder.js
 * @description Database seeder utility.
 * Seeds the Super Admin account on first application run.
 * Also provides seeder functions for demo data.
 */

const User = require('../models/User');
const { ROLES } = require('../config/constants');
const logger = require('./logger');

/**
 * Seed the Super Admin user if it doesn't already exist.
 * Credentials come from environment variables.
 */
const seedSuperAdmin = async () => {
  try {
    const existing = await User.findOne({ role: ROLES.SUPER_ADMIN });
    if (existing) {
      logger.info(`✅ Super Admin already exists: ${existing.email}`);
      return;
    }

    const superAdmin = await User.create({
      firstName: 'Super',
      lastName: 'Administrator',
      email: process.env.SUPER_ADMIN_EMAIL || 'superadmin@opspilot.com',
      password: process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@123',
      role: ROLES.SUPER_ADMIN,
      isEmailVerified: true,
      isActive: true,
      company: null,
    });

    logger.info(`✅ Super Admin seeded: ${superAdmin.email}`);
    logger.warn(`⚠️  IMPORTANT: Change the default Super Admin password immediately!`);
  } catch (err) {
    logger.error(`❌ Super Admin seeding failed: ${err.message}`);
  }
};

module.exports = { seedSuperAdmin };
