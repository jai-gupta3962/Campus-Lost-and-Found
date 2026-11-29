const db = require('../config/db');
const cache = require('../config/cache');
const Claim = require('../models/Claim');

/**
 * Submit a claim for an item
 * POST /api/claims
 */
async function submitClaim(req, res, next) {
  try {
    const itemId = parseInt(req.body.itemId ?? req.params.id, 10);
    const { message } = req.body;
    const userId = req.user.id;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const itemCheck = await db.query('SELECT * FROM items WHERE id = $1;', [itemId]);
    if (itemCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    const item = itemCheck.rows[0];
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

    const duplicate = await db.query(
      `SELECT id FROM claims WHERE item_id = $1 AND user_id = $2 AND status IN ('PENDING', 'APPROVED');`,
      [itemId, userId]
    );
    if (duplicate.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'You already have an active claim on this item.',
      });
    }

    const created = await Claim.create({ itemId, userId, message });

    return res.status(201).json({
      success: true,
      message: 'Claim submitted successfully. Pending administrator or owner review.',
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get claims submitted by the current user
 * GET /api/claims/mine
 */
async function myClaims(req, res, next) {
  try {
    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const claims = await Claim.findMine(req.user.id);

    return res.json({
      success: true,
      count: claims.length,
      data: claims,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get claims for a specific item (Authorized for Item Owner or ADMIN)
 * GET /api/claims/item/:itemId
 */
async function getItemClaims(req, res, next) {
  try {
    const { itemId } = req.params;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const itemRes = await db.query('SELECT id, user_id FROM items WHERE id = $1;', [itemId]);
    if (itemRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    const item = itemRes.rows[0];
    if (req.user.role !== 'ADMIN' && req.user.id !== item.user_id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. Only the item owner or an ADMIN can view claims for this item.',
      });
    }

    const claims = await Claim.findByItem(itemId);

    return res.json({
      success: true,
      count: claims.length,
      data: claims,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Review claim (Approve or Reject)
 * PATCH /api/claims/:id
 * Allowed for ADMIN or the item owner
 */
async function reviewClaim(req, res, next) {
  const client = await db.pool.connect();
  let txStarted = false;
  try {
    const { id } = req.params;
    const targetStatus = req.body.status.toUpperCase();

    const claim = await Claim.findByIdWithItem(id);
    if (!claim) {
      return res.status(404).json({ success: false, error: 'Claim not found.' });
    }

    if (req.user.role !== 'ADMIN' && req.user.id !== claim.item_owner_id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden. Only the item reporter or an ADMIN can review this claim.',
      });
    }

    if (claim.status !== 'PENDING') {
      return res.status(400).json({
        success: false,
        error: `Claim has already been ${claim.status.toLowerCase()}.`,
      });
    }

    if (targetStatus === 'APPROVED' && ['CLAIMED', 'RETURNED'].includes(claim.item_status)) {
      return res.status(400).json({
        success: false,
        error: `Item is already ${claim.item_status.toLowerCase()} and cannot approve another claim.`,
      });
    }

    await client.query('BEGIN');
    txStarted = true;

    const updatedClaimRes = await client.query(
      `UPDATE claims SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *;`,
      [targetStatus, id]
    );

    if (targetStatus === 'APPROVED') {
      await client.query(
        `UPDATE items SET status = 'CLAIMED', updated_at = CURRENT_TIMESTAMP WHERE id = $1;`,
        [claim.item_id]
      );
      await client.query(
        `UPDATE claims SET status = 'REJECTED', updated_at = CURRENT_TIMESTAMP
         WHERE item_id = $1 AND id <> $2 AND status = 'PENDING';`,
        [claim.item_id, id]
      );
    }

    await client.query('COMMIT');
    txStarted = false;

    await cache.del('items:search:*');
    await cache.del('items:stats');
    await cache.del(`items:detail:${claim.item_id}`);

    return res.json({
      success: true,
      message: `Claim successfully ${targetStatus.toLowerCase()}.`,
      data: updatedClaimRes.rows[0],
    });
  } catch (error) {
    if (txStarted) {
      await client.query('ROLLBACK').catch(() => {});
    }
    if (error.code === 'ECONNREFUSED' || error.message?.includes('connect')) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }
    next(error);
  } finally {
    client.release();
  }
}

module.exports = {
  submitClaim,
  myClaims,
  getItemClaims,
  reviewClaim,
};
