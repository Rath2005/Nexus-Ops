const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { adminOnly } = require('../middleware/role.middleware');
const { uploadAttachments, handleUploadError } = require('../middleware/upload.middleware');
const assetController = require('../controllers/asset.controller');

router.use(protect);

router.route('/')
  .get(assetController.getAllAssets)
  .post(adminOnly, uploadAttachments, handleUploadError, assetController.createAsset);

router.route('/:id')
  .get(assetController.getAsset)
  .put(adminOnly, uploadAttachments, handleUploadError, assetController.updateAsset)
  .delete(adminOnly, assetController.deleteAsset);

// ── Asset Assignments ──────────────────────────────────────────────────────
router.route('/:id/assign')
  .post(adminOnly, assetController.assignAsset);

router.route('/:id/return')
  .post(adminOnly, assetController.returnAsset);

router.get('/:id/history', assetController.getAssetHistory);

// ── Maintenance ────────────────────────────────────────────────────────────
router.route('/:id/maintenance')
  .get(assetController.getMaintenanceLogs)
  .post(adminOnly, assetController.createMaintenanceLog);

router.route('/:id/maintenance/:logId')
  .put(adminOnly, assetController.updateMaintenanceLog);

module.exports = router;
