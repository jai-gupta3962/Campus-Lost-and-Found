const express = require('express');
const router = express.Router();
const claimController = require('../controllers/claimController');
const { authenticate } = require('../middleware/authenticate');
const {
  validateNumericParam,
  validateSubmitClaim,
  validateReviewClaim,
} = require('../middleware/validation');

// Submit claim (authenticated user)
router.post('/', authenticate, validateSubmitClaim, claimController.submitClaim);

// View current user's claims
router.get('/mine', authenticate, claimController.myClaims);

// View claims for a given item (Item owner or Admin)
router.get('/item/:itemId', authenticate, validateNumericParam('itemId'), claimController.getItemClaims);

// Review claim (Admin or Item Owner)
router.patch('/:id', authenticate, validateNumericParam('id'), validateReviewClaim, claimController.reviewClaim);

module.exports = router;
