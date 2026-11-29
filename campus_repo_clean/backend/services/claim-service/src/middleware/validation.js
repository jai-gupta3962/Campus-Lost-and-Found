function validateNumericParam(paramName = 'id') {
  return (req, res, next) => {
    const val = parseInt(req.params[paramName], 10);
    if (!Number.isInteger(val) || val <= 0) {
      return res.status(400).json({
        success: false,
        error: `Invalid numeric '${paramName}' parameter.`,
      });
    }
    req.params[paramName] = String(val);
    next();
  };
}

function validateSubmitClaim(req, res, next) {
  const itemId = req.body?.itemId ?? req.params?.id;
  const { message } = req.body || {};

  if (!itemId || !Number.isInteger(parseInt(itemId, 10)) || parseInt(itemId, 10) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Valid itemId is required.',
    });
  }
  if (!message || typeof message !== 'string' || message.trim().length < 5) {
    return res.status(400).json({
      success: false,
      error: 'Verification message must be at least 5 characters long.',
    });
  }
  next();
}

function validateReviewClaim(req, res, next) {
  const { status } = req.body || {};
  if (!status || !['APPROVED', 'REJECTED'].includes(String(status).toUpperCase())) {
    return res.status(400).json({
      success: false,
      error: "Status must be either 'APPROVED' or 'REJECTED'.",
    });
  }
  next();
}

function validateCreateReport(req, res, next) {
  const itemId = req.body?.itemId ?? req.params?.id;
  const { reason } = req.body || {};

  if (!itemId || !Number.isInteger(parseInt(itemId, 10)) || parseInt(itemId, 10) <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Valid itemId is required.',
    });
  }
  if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
    return res.status(400).json({
      success: false,
      error: 'Reason must be at least 5 characters long.',
    });
  }
  next();
}

function validateResolveReport(req, res, next) {
  const { status = 'RESOLVED' } = req.body || {};
  if (!['OPEN', 'RESOLVED'].includes(String(status).toUpperCase())) {
    return res.status(400).json({
      success: false,
      error: "Report status must be 'OPEN' or 'RESOLVED'.",
    });
  }
  next();
}

module.exports = {
  validateNumericParam,
  validateSubmitClaim,
  validateReviewClaim,
  validateCreateReport,
  validateResolveReport,
};

