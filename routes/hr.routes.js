const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { hrAccess } = require('../middleware/role.middleware');
const c = require('../controllers/hr.controller');

router.use(protect);

router.get('/summary',              c.getHRSummary);
router.route('/leaves').get(hrAccess, c.getLeaves).post(c.applyLeave);
router.patch('/leaves/:id/approve', hrAccess, c.approveLeave);
router.patch('/leaves/:id/cancel',  c.cancelLeave);
router.route('/attendance').get(hrAccess, c.getAttendance).post(hrAccess, c.markAttendance);
router.post('/attendance/clock-in',  c.clockIn);
router.post('/attendance/clock-out', c.clockOut);
router.route('/payroll').get(hrAccess, c.getPayrollRecords).post(hrAccess, c.createPayrollRecord);
router.route('/jobs').get(c.getJobPostings).post(hrAccess, c.createJobPosting);
router.put('/jobs/:id', hrAccess, c.updateJobPosting);

module.exports = router;
