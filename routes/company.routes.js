const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const validate = require('../middleware/validate.middleware');
const companyController = require('../controllers/company.controller');
const { uploadLogo, handleUploadError } = require('../middleware/upload.middleware');

router.use(protect);

router.route('/')
  .get(adminOnly, companyController.getCompanies)
  .post(adminOnly, uploadLogo, handleUploadError, companyController.createCompany);

router.route('/:id')
  .get(companyController.getCompany)
  .put(adminOnly, uploadLogo, handleUploadError, companyController.updateCompany)
  .delete(adminOnly, companyController.deleteCompany);

router.route('/:id/departments')
  .get(companyController.getDepartments)
  .post(adminOnly, companyController.createDepartment);

router.route('/:id/departments/:deptId')
  .put(adminOnly, companyController.updateDepartment)
  .delete(adminOnly, companyController.deleteDepartment);

router.route('/:id/branches')
  .get(companyController.getBranches)
  .post(adminOnly, companyController.createBranch);

router.route('/:id/branches/:branchId')
  .put(adminOnly, companyController.updateBranch)
  .delete(adminOnly, companyController.deleteBranch);

router.route('/:id/teams')
  .get(companyController.getTeams)
  .post(adminOnly, companyController.createTeam);

router.route('/:id/teams/:teamId')
  .put(adminOnly, companyController.updateTeam)
  .delete(adminOnly, companyController.deleteTeam);

module.exports = router;
