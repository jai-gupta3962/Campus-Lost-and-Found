const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('../config/db');
const cache = require('../config/cache');
const Item = require('../models/Item');

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

// Forward-only item status lifecycle: LOST -> FOUND -> CLAIMED -> RETURNED
const ALLOWED_TRANSITIONS = {
  LOST: ['FOUND', 'CLAIMED'],
  FOUND: ['CLAIMED', 'RETURNED'],
  CLAIMED: ['RETURNED'],
  RETURNED: [],
};

function saveBase64Image(imageData) {
  if (!imageData || typeof imageData !== 'string') return null;

  const match = imageData.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
  if (!match) {
    throw Object.assign(new Error('Unsupported image format. Please upload PNG, JPG, WEBP, or GIF.'), {
      statusCode: 400,
    });
  }

  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');

  if (buffer.length > 3 * 1024 * 1024) {
    throw Object.assign(new Error('Image size must be 3 MB or less.'), { statusCode: 400 });
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const filename = `item-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

async function invalidateItemCaches(itemId = null) {
  await cache.del('items:search:*');
  await cache.del('items:stats');
  if (itemId) {
    await cache.del(`items:detail:${itemId}`);
  }
}

/**
 * Search and list items with filtering, sorting, pagination, and Redis cache-aside
 * GET /api/items?q=&category=&location=&type=&status=&sort=&page=&limit=
 */
async function searchItems(req, res, next) {
  try {
    const {
      q = '',
      category = '',
      location = '',
      type = '',
      status = '',
      userId = '',
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const cacheKey = `items:search:${q || 'all'}:${category || 'all'}:${location || 'all'}:${type || 'all'}:${status || 'all'}:${userId || 'all'}:${sort}:${page}:${limit}`;

    const cachedPayload = await cache.get(cacheKey);
    if (cachedPayload) {
      return res.json({
        success: true,
        source: 'cache',
        count: cachedPayload.items.length,
        total: cachedPayload.total,
        page: cachedPayload.page,
        limit: cachedPayload.limit,
        totalPages: cachedPayload.totalPages,
        data: cachedPayload.items,
      });
    }

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unreachable. Start PostgreSQL service to fetch items.',
        databaseStatus: dbStatus,
      });
    }

    const payload = await Item.search({ q, category, location, type, status, userId, sort, page, limit });

    await cache.set(cacheKey, payload, 300);

    return res.json({
      success: true,
      source: 'database',
      count: payload.items.length,
      total: payload.total,
      page: payload.page,
      limit: payload.limit,
      totalPages: payload.totalPages,
      data: payload.items,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get items created by the logged-in user
 * GET /api/items/mine
 */
async function getMyItems(req, res, next) {
  try {
    const { q = '', type = '', status = '', sort = 'newest', page = 1, limit = 50 } = req.query;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database is currently unreachable.' });
    }

    const payload = await Item.search({
      q,
      type,
      status,
      userId: req.user.id,
      sort,
      page,
      limit,
    });

    return res.json({
      success: true,
      count: payload.items.length,
      total: payload.total,
      page: payload.page,
      totalPages: payload.totalPages,
      data: payload.items,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get campus item statistics and filter facets
 * GET /api/items/stats
 */
async function getStats(req, res, next) {
  try {
    const cachedStats = await cache.get('items:stats');
    if (cachedStats) {
      return res.json({
        success: true,
        source: 'cache',
        data: cachedStats,
      });
    }

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database is currently unreachable.' });
    }

    const stats = await Item.getStats();
    await cache.set('items:stats', stats, 120);

    return res.json({
      success: true,
      source: 'database',
      data: stats,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get item details by ID
 * GET /api/items/:id
 */
async function getItem(req, res, next) {
  try {
    const { id } = req.params;

    const cacheKey = `items:detail:${id}`;
    const cachedItem = await cache.get(cacheKey);
    if (cachedItem) {
      return res.json({
        success: true,
        source: 'cache',
        data: cachedItem,
      });
    }

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unreachable.',
        databaseStatus: dbStatus,
      });
    }

    const item = await Item.findById(id);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    await cache.set(cacheKey, item, 300);

    return res.json({
      success: true,
      source: 'database',
      data: item,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Create a new lost or found post
 * POST /api/items
 */
async function createItem(req, res, next) {
  try {
    const { title, description, category, location, type, event_date, eventDate, image_url, imageUrl, imageData } =
      req.body;
    const userId = req.user.id;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({
        success: false,
        message: 'Database is currently unreachable.',
        databaseStatus: dbStatus,
      });
    }

    let resolvedImageUrl = imageUrl || image_url || null;
    if (imageData) {
      resolvedImageUrl = saveBase64Image(imageData);
    }

    const created = await Item.create({
      userId,
      title,
      description,
      category,
      location,
      type,
      eventDate: eventDate || event_date || null,
      imageUrl: resolvedImageUrl,
    });

    await invalidateItemCaches(created.id);

    return res.status(201).json({
      success: true,
      message: 'Item post created successfully.',
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update item details
 * PUT /api/items/:id
 */
async function updateItem(req, res, next) {
  try {
    const { id } = req.params;
    const { title, description, category, location, type, event_date, eventDate, image_url, imageUrl, imageData } =
      req.body;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const existing = await Item.findRawById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    if (existing.user_id !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. You can only update your own posts unless you are an ADMIN.',
      });
    }

    let resolvedImageUrl = imageUrl !== undefined ? imageUrl : image_url;
    if (imageData) {
      resolvedImageUrl = saveBase64Image(imageData);
    }

    const updated = await Item.update(id, {
      title,
      description,
      category,
      location,
      type,
      eventDate: eventDate || event_date,
      imageUrl: resolvedImageUrl,
    });

    await invalidateItemCaches(id);

    return res.json({
      success: true,
      message: 'Item updated successfully.',
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete item post
 * DELETE /api/items/:id
 */
async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const existing = await Item.findRawById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    if (existing.user_id !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. Only the author or an ADMIN can delete this post.',
      });
    }

    await Item.remove(id);
    await invalidateItemCaches(id);

    return res.json({
      success: true,
      message: 'Item deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update item status lifecycle (LOST -> FOUND -> CLAIMED -> RETURNED)
 * PATCH /api/items/:id/status
 */
async function updateStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const targetStatus = status.toUpperCase();

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const existing = await Item.findRawById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    if (existing.user_id !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. Only item owner or ADMIN can update status.',
      });
    }

    if (existing.status === targetStatus) {
      return res.status(400).json({
        success: false,
        error: `Item is already in '${targetStatus}' status.`,
      });
    }

    const allowedNext = ALLOWED_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status transition from '${existing.status}' to '${targetStatus}'. Allowed next statuses: ${
          allowedNext.length > 0 ? allowedNext.join(', ') : 'none (final state)'
        }.`,
      });
    }

    const updated = await Item.updateStatus(id, targetStatus);
    await invalidateItemCaches(id);

    return res.json({
      success: true,
      message: `Item status updated to ${targetStatus}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * LLD compatibility endpoint: POST /api/items/:id/claims
 */
async function submitClaimForItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.id, 10);
    const { message } = req.body || {};
    const userId = req.user.id;

    if (!message || typeof message !== 'string' || message.trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Verification message must be at least 5 characters long.',
      });
    }

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const item = await Item.findRawById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    if (item.user_id === userId) {
      return res.status(400).json({
        success: false,
        error: 'You cannot submit a claim on an item you reported.',
      });
    }

    if (['CLAIMED', 'RETURNED'].includes(item.status)) {
      return res.status(400).json({
        success: false,
        error: `This item is already ${item.status.toLowerCase()} and cannot accept new claims.`,
      });
    }

    const existingClaim = await db.query(
      `SELECT id FROM claims WHERE item_id = $1 AND user_id = $2 AND status IN ('PENDING', 'APPROVED');`,
      [itemId, userId]
    );
    if (existingClaim.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'You already have an active claim on this item.',
      });
    }

    const result = await db.query(
      `INSERT INTO claims (item_id, user_id, message, status) VALUES ($1, $2, $3, 'PENDING') RETURNING *;`,
      [itemId, userId, message.trim()]
    );

    return res.status(201).json({
      success: true,
      message: 'Claim submitted successfully. Pending administrator or owner review.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * LLD compatibility endpoint: POST /api/items/:id/report
 */
async function reportItem(req, res, next) {
  try {
    const itemId = parseInt(req.params.id, 10);
    const { reason } = req.body || {};
    const userId = req.user.id;

    if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
      return res.status(400).json({
        success: false,
        error: 'Report reason must be at least 5 characters long.',
      });
    }

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const item = await Item.findRawById(itemId);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    const existingReport = await db.query(
      `SELECT id FROM reports WHERE item_id = $1 AND user_id = $2 AND status = 'OPEN';`,
      [itemId, userId]
    );
    if (existingReport.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'You have already reported this item and it is awaiting review.',
      });
    }

    const result = await db.query(
      `INSERT INTO reports (item_id, user_id, reason, status) VALUES ($1, $2, $3, 'OPEN') RETURNING *;`,
      [itemId, userId, reason.trim()]
    );

    return res.status(201).json({
      success: true,
      message: 'Report filed successfully. Proctor team will review.',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  searchItems,
  getMyItems,
  getStats,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  updateStatus,
  submitClaimForItem,
  reportItem,
};
