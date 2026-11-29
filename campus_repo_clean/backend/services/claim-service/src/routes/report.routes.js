const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate } = require('../middleware/authenticate');
const { authorize } = require('../middleware/authorize');
const {
  validateNumericParam,
  validateCreateReport,
  validateResolveReport,
} = require('../middleware/validation');

// Submit report against post
router.post('/', authenticate, validateCreateReport, reportController.createReport);

// View all reports (Admin only)
router.get('/', authenticate, authorize('ADMIN'), reportController.listReports);

// Resolve report (Admin only)
router.patch('/:id', authenticate, authorize('ADMIN'), validateNumericParam('id'), validateResolveReport, reportController.resolveReport);

module.exports = router;
