const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const claimController = require('../controllers/claimController');
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const {
  validateNumericParam,
  validateReviewClaim,
  validateResolveReport,
} = require('../middleware/validation');

// All /api/admin endpoints require ADMIN role
router.use(authenticate, authorize('ADMIN'));

router.get('/overview', adminController.getOverview);
router.get('/items', adminController.listItems);
router.patch('/items/:id/status', validateNumericParam('id'), adminController.updateItemStatus);
router.delete('/items/:id', validateNumericParam('id'), adminController.deleteItem);

router.get('/claims', adminController.listClaims);
router.patch('/claims/:id', validateNumericParam('id'), validateReviewClaim, claimController.reviewClaim);

router.get('/reports', adminController.listReports);
router.patch('/reports/:id', validateNumericParam('id'), validateResolveReport, reportController.resolveReport);

router.get('/users', adminController.listUsers);
router.patch('/users/:id/role', validateNumericParam('id'), adminController.updateUserRole);

module.exports = router;

