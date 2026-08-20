const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { adminOnly, financeAccess } = require('../middleware/role.middleware');
const inventoryController = require('../controllers/inventory.controller');

router.use(protect);

// ── Inventory Items ────────────────────────────────────────────────────────
router.route('/items')
  .get(inventoryController.getAllItems)
  .post(adminOnly, inventoryController.createItem);

router.route('/items/:id')
  .get(inventoryController.getItem)
  .put(adminOnly, inventoryController.updateItem)
  .delete(adminOnly, inventoryController.deleteItem);

// ── Vendors ─────────────────────────────────────────────────────────────
router.route('/vendors')
  .get(inventoryController.getAllVendors)
  .post(adminOnly, inventoryController.createVendor);

router.route('/vendors/:id')
  .get(inventoryController.getVendor)
  .put(adminOnly, inventoryController.updateVendor)
  .delete(adminOnly, inventoryController.deleteVendor);

// ── Purchase Orders ────────────────────────────────────────────────────────
router.route('/purchase-orders')
  .get(inventoryController.getAllPurchaseOrders)
  .post(financeAccess, inventoryController.createPurchaseOrder);

router.route('/purchase-orders/:id')
  .get(inventoryController.getPurchaseOrder)
  .put(financeAccess, inventoryController.updatePurchaseOrder);

router.put('/purchase-orders/:id/approve', financeAccess, inventoryController.approvePurchaseOrder);
router.put('/purchase-orders/:id/receive', financeAccess, inventoryController.receivePurchaseOrder);

module.exports = router;
