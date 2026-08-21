/**
 * @file test-routing.js
 * @description Script to verify database model slug generation and URL normalization middleware.
 */

'use strict';

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Project = require('../models/Project');
const InventoryItem = require('../models/InventoryItem');
const urlNormalize = require('../middleware/urlNormalize.middleware');

async function testModels() {
  console.log('--- Testing MongoDB Model Slug/Username Generation ---');

  // Connect to DB
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/opspilot-test');
  console.log('✅ Connected to MongoDB');

  // Clean up any test records
  await User.deleteMany({ email: /@test-routing-system\.com/ });
  await Project.deleteMany({ name: /Test Routing Project/ });
  await InventoryItem.deleteMany({ name: /Test Routing Item/ });

  // 1. Test User username generation
  const testUser = await User.create({
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane.doe@test-routing-system.com',
    password: 'Password@123',
    role: 'company_admin',
    isActive: true,
  });
  console.log(`👤 Created User. Generated username: "${testUser.username}" (Expected: "jane-doe")`);
  if (testUser.username !== 'jane-doe') {
    throw new Error(`Username mismatch: got ${testUser.username}`);
  }

  // 2. Test User duplicate username uniqueness
  const testUser2 = await User.create({
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane.doe2@test-routing-system.com',
    password: 'Password@123',
    role: 'employee',
    isActive: true,
  });
  console.log(`👤 Created duplicate User. Generated username: "${testUser2.username}" (Expected: "jane-doe-1")`);
  if (testUser2.username !== 'jane-doe-1') {
    throw new Error(`Username uniqueness failed: got ${testUser2.username}`);
  }

  // Create dummy company for project/inventory items
  const Company = require('../models/Company');
  await Company.deleteMany({ name: 'Test Routing Company' });
  const testCompany = await Company.create({
    name: 'Test Routing Company',
    admin: testUser._id
  });

  // 3. Test Project slug generation
  const testProject = await Project.create({
    name: 'Test Routing Project!',
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    company: testCompany._id,
    createdBy: testUser._id,
    manager: testUser._id,
  });
  console.log(`📂 Created Project. Generated slug: "${testProject.slug}" (Expected: "test-routing-project")`);
  if (testProject.slug !== 'test-routing-project') {
    throw new Error(`Project slug mismatch: got ${testProject.slug}`);
  }

  // 4. Test Project duplicate slug uniqueness
  const testProject2 = await Project.create({
    name: 'Test Routing Project!',
    startDate: new Date(),
    endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    company: testCompany._id,
    createdBy: testUser._id,
    manager: testUser._id,
  });
  console.log(`📂 Created duplicate Project. Generated slug: "${testProject2.slug}" (Expected: "test-routing-project-1")`);
  if (testProject2.slug !== 'test-routing-project-1') {
    throw new Error(`Project slug uniqueness failed: got ${testProject2.slug}`);
  }

  // 5. Test InventoryItem slug generation
  const testItem = await InventoryItem.create({
    name: 'Test Routing Item #1',
    category: 'electronics',
    company: testCompany._id,
    createdBy: testUser._id,
  });
  console.log(`📦 Created InventoryItem. Generated slug: "${testItem.slug}" (Expected: "test-routing-item-1")`);
  if (testItem.slug !== 'test-routing-item-1') {
    throw new Error(`InventoryItem slug mismatch: got ${testItem.slug}`);
  }

  // Clean up
  await User.deleteMany({ email: /@test-routing-system\.com/ });
  await Company.deleteMany({ name: 'Test Routing Company' });
  await Project.deleteMany({ name: /Test Routing Project/ });
  await InventoryItem.deleteMany({ name: /Test Routing Item/ });
  console.log('✅ Model tests passed and cleaned up successfully.');
}

function testMiddleware() {
  console.log('\n--- Testing URL Normalization & Pretty URL Middleware ---');

  const runMiddleware = (path, query) => {
    let redirectedUrl = null;
    let redirectedStatus = null;

    const req = {
      path,
      query,
    };

    const res = {
      redirect: (status, url) => {
        redirectedStatus = status;
        redirectedUrl = url;
      }
    };

    let nextCalled = false;
    const next = () => {
      nextCalled = true;
    };

    urlNormalize(req, res, next);

    return { redirectedStatus, redirectedUrl, nextCalled };
  };

  // Test case 1: Normal URL should pass straight through
  const tc1 = runMiddleware('/dashboard', { active: 'true' });
  console.log('1. Normal URL /dashboard?active=true:', tc1.nextCalled ? '✅ Passed straight through' : '❌ Failed');
  if (!tc1.nextCalled || tc1.redirectedUrl) {
    throw new Error('Normal URL failed normalization check');
  }

  // Test case 2: Uppercase characters and trailing slash should redirect
  const tc2 = runMiddleware('/DASHboard/', {});
  console.log(`2. Uppercase + Trailing slash /DASHboard/ -> redirect to: "${tc2.redirectedUrl}" (Expected: "/dashboard")`);
  if (tc2.redirectedUrl !== '/dashboard' || tc2.redirectedStatus !== 301) {
    throw new Error('Case/trailing slash normalization failed');
  }

  // Test case 3: Double slashes should redirect
  const tc3 = runMiddleware('//projects//list/', {});
  console.log(`3. Double slashes //projects//list/ -> redirect to: "${tc3.redirectedUrl}" (Expected: "/projects/list")`);
  if (tc3.redirectedUrl !== '/projects/list' || tc3.redirectedStatus !== 301) {
    throw new Error('Double slashes normalization failed');
  }

  // Test case 4: Tracking & empty parameters should be stripped
  const tc4 = runMiddleware('/dashboard', { utm_source: 'google', empty_val: '', keep_me: 'yes' });
  console.log(`4. Tracking & empty parameters -> redirect to: "${tc4.redirectedUrl}" (Expected: "/dashboard?keep_me=yes")`);
  if (tc4.redirectedUrl !== '/dashboard?keep_me=yes' || tc4.redirectedStatus !== 301) {
    throw new Error('Tracking/empty parameters strip failed');
  }

  // Test case 5: API routes and asset files should be ignored
  const tc5 = runMiddleware('/api/v1/projects/', {});
  console.log('5. API route check /api/v1/projects/:', tc5.nextCalled ? '✅ Ignored' : '❌ Redirected');
  if (!tc5.nextCalled) {
    throw new Error('API route was incorrectly intercepted');
  }

  const tc6 = runMiddleware('/css/main.CSS', {});
  console.log('6. Static asset file /css/main.CSS:', tc6.nextCalled ? '✅ Ignored' : '❌ Redirected');
  if (!tc6.nextCalled) {
    throw new Error('Static asset file was incorrectly intercepted');
  }

  console.log('✅ Middleware tests passed successfully.');
}

(async () => {
  try {
    testMiddleware();
    await testModels();
    mongoose.disconnect();
    console.log('\n⭐ ALL TESTS PASSED SUCCESSFULLY! ⭐');
    process.exit(0);
  } catch (err) {
    console.error('❌ Test failed:', err.message);
    mongoose.disconnect();
    process.exit(1);
  }
})();
