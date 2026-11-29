const express = require('express');
const router = express.Router();
const itemController = require('../controllers/itemController');
const { authenticate } = require('../middleware/authenticate');
const {
  validateIdParam,
  validateCreateItem,
  validateUpdateItem,
  validateStatusUpdate,
} = require('../middleware/validation');

// Public stats & search routes (specific paths before :id)
router.get('/stats', itemController.getStats);
router.get('/mine', authenticate, itemController.getMyItems);
router.get('/', itemController.searchItems);
router.get('/:id', validateIdParam, itemController.getItem);

// Protected item CRUD & status lifecycle
router.post('/', authenticate, validateCreateItem, itemController.createItem);
router.put('/:id', authenticate, validateIdParam, validateUpdateItem, itemController.updateItem);
router.delete('/:id', authenticate, validateIdParam, itemController.deleteItem);
router.patch('/:id/status', authenticate, validateIdParam, validateStatusUpdate, itemController.updateStatus);

// LLD compatibility routes for claiming & reporting directly on /api/items/:id/...
router.post('/:id/claims', authenticate, validateIdParam, itemController.submitClaimForItem);
router.post('/:id/report', authenticate, validateIdParam, itemController.reportItem);

module.exports = router;
