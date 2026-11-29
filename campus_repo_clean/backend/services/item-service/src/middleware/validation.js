function validateIdParam(req, res, next) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      error: 'Invalid numeric ID parameter.',
    });
  }
  req.params.id = String(id);
  next();
}

function validateCreateItem(req, res, next) {
  const { title, description, category, location, type } = req.body || {};

  if (!title || typeof title !== 'string' || title.trim().length < 3) {
    return res.status(400).json({
      success: false,
      error: 'Title must be at least 3 characters long.',
    });
  }
  if (!description || typeof description !== 'string' || description.trim().length < 10) {
    return res.status(400).json({
      success: false,
      error: 'Description must be at least 10 characters long.',
    });
  }
  if (!category || typeof category !== 'string' || !category.trim()) {
    return res.status(400).json({
      success: false,
      error: 'Category is required.',
    });
  }
  if (!location || typeof location !== 'string' || location.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: 'Location must be at least 2 characters long.',
    });
  }
  if (!type || !['LOST', 'FOUND'].includes(String(type).toUpperCase())) {
    return res.status(400).json({
      success: false,
      error: "Item type must be either 'LOST' or 'FOUND'.",
    });
  }

  next();
}

function validateUpdateItem(req, res, next) {
  const { title, description, category, location, type } = req.body || {};

  if (title !== undefined && (typeof title !== 'string' || title.trim().length < 3)) {
    return res.status(400).json({ success: false, error: 'Title must be at least 3 characters long.' });
  }
  if (description !== undefined && (typeof description !== 'string' || description.trim().length < 10)) {
    return res.status(400).json({ success: false, error: 'Description must be at least 10 characters long.' });
  }
  if (category !== undefined && (typeof category !== 'string' || !category.trim())) {
    return res.status(400).json({ success: false, error: 'Category cannot be empty.' });
  }
  if (location !== undefined && (typeof location !== 'string' || location.trim().length < 2)) {
    return res.status(400).json({ success: false, error: 'Location must be at least 2 characters long.' });
  }
  if (type !== undefined && !['LOST', 'FOUND'].includes(String(type).toUpperCase())) {
    return res.status(400).json({ success: false, error: "Type must be 'LOST' or 'FOUND'." });
  }

  next();
}

function validateStatusUpdate(req, res, next) {
  const { status } = req.body || {};
  const validStatuses = ['LOST', 'FOUND', 'CLAIMED', 'RETURNED'];
  if (!status || !validStatuses.includes(String(status).toUpperCase())) {
    return res.status(400).json({
      success: false,
      error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
    });
  }
  next();
}

module.exports = {
  validateIdParam,
  validateCreateItem,
  validateUpdateItem,
  validateStatusUpdate,
};

