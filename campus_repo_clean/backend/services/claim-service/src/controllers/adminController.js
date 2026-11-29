const db = require('../config/db');
const cache = require('../config/cache');
const Claim = require('../models/Claim');
const Report = require('../models/Report');

const ALLOWED_TRANSITIONS = {
  LOST: ['FOUND', 'CLAIMED'],
  FOUND: ['CLAIMED', 'RETURNED'],
  CLAIMED: ['RETURNED'],
  RETURNED: [],
};

/**
 * Get admin dashboard overview metrics & recent activity
 * GET /api/admin/overview
 */
async function getOverview(req, res, next) {
  try {
    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const [usersRes, itemsRes, claimsRes, reportsRes, recentItemsRes] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*)::int AS total_users,
          COUNT(*) FILTER (WHERE role = 'STUDENT')::int AS student_count,
          COUNT(*) FILTER (WHERE role = 'ADMIN')::int AS admin_count
        FROM users;
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total_items,
          COUNT(*) FILTER (WHERE status = 'LOST')::int AS lost_count,
          COUNT(*) FILTER (WHERE status = 'FOUND')::int AS found_count,
          COUNT(*) FILTER (WHERE status = 'CLAIMED')::int AS claimed_count,
          COUNT(*) FILTER (WHERE status = 'RETURNED')::int AS returned_count
        FROM items;
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total_claims,
          COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_claims,
          COUNT(*) FILTER (WHERE status = 'APPROVED')::int AS approved_claims,
          COUNT(*) FILTER (WHERE status = 'REJECTED')::int AS rejected_claims
        FROM claims;
      `),
      db.query(`
        SELECT
          COUNT(*)::int AS total_reports,
          COUNT(*) FILTER (WHERE status = 'OPEN')::int AS open_reports,
          COUNT(*) FILTER (WHERE status = 'RESOLVED')::int AS resolved_reports
        FROM reports;
      `),
      db.query(`
        SELECT i.id, i.title, i.category, i.location, i.type, i.status, i.created_at, u.name AS reported_by
        FROM items i
        JOIN users u ON i.user_id = u.id
        ORDER BY i.created_at DESC
        LIMIT 5;
      `),
    ]);

    return res.json({
      success: true,
      data: {
        users: usersRes.rows[0],
        items: itemsRes.rows[0],
        claims: claimsRes.rows[0],
        reports: reportsRes.rows[0],
        recentItems: recentItemsRes.rows,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List all items for admin management
 * GET /api/admin/items
 */
async function listItems(req, res, next) {
  try {
    const { q = '', type = '', status = '' } = req.query;
    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const conditions = [];
    const values = [];
    let idx = 1;

    if (q) {
      conditions.push(`(i.title ILIKE $${idx} OR i.description ILIKE $${idx} OR i.location ILIKE $${idx})`);
      values.push(`%${q.trim()}%`);
      idx++;
    }
    if (type && type !== 'ALL') {
      conditions.push(`i.type = $${idx}`);
      values.push(type.toUpperCase());
      idx++;
    }
    if (status && status !== 'ALL') {
      conditions.push(`i.status = $${idx}`);
      values.push(status.toUpperCase());
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await db.query(
      `SELECT 
        i.id, i.title, i.description, i.category, i.location, i.type, i.status,
        i.event_date, i.image_url, i.created_at, i.updated_at,
        u.id AS user_id, u.name AS reported_by, u.email AS reporter_email,
        (SELECT COUNT(*)::int FROM claims c WHERE c.item_id = i.id AND c.status = 'PENDING') AS pending_claims_count,
        (SELECT COUNT(*)::int FROM reports r WHERE r.item_id = i.id AND r.status = 'OPEN') AS open_reports_count
      FROM items i
      JOIN users u ON i.user_id = u.id
      ${whereClause}
      ORDER BY i.created_at DESC;`,
      values
    );

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin update item status (follows lifecycle rules)
 * PATCH /api/admin/items/:id/status
 */
async function updateItemStatus(req, res, next) {
  try {
    const { id } = req.params;
    const targetStatus = String(req.body?.status || '').toUpperCase();
    const validStatuses = ['LOST', 'FOUND', 'CLAIMED', 'RETURNED'];

    if (!validStatuses.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
      });
    }

    const existingRes = await db.query('SELECT * FROM items WHERE id = $1;', [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    const existing = existingRes.rows[0];
    if (existing.status === targetStatus) {
      return res.status(400).json({ success: false, error: `Item is already '${targetStatus}'.` });
    }

    const allowedNext = ALLOWED_TRANSITIONS[existing.status] || [];
    if (!allowedNext.includes(targetStatus)) {
      return res.status(400).json({
        success: false,
        error: `Invalid status transition from '${existing.status}' to '${targetStatus}'.`,
      });
    }

    const updated = await db.query(
      `UPDATE items SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *;`,
      [targetStatus, id]
    );

    await cache.del('items:search:*');
    await cache.del('items:stats');
    await cache.del(`items:detail:${id}`);

    return res.json({
      success: true,
      message: `Item status updated to ${targetStatus}.`,
      data: updated.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin delete an item
 * DELETE /api/admin/items/:id
 */
async function deleteItem(req, res, next) {
  try {
    const { id } = req.params;
    const existingRes = await db.query('SELECT id FROM items WHERE id = $1;', [id]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    await db.query('DELETE FROM items WHERE id = $1;', [id]);
    await cache.del('items:search:*');
    await cache.del('items:stats');
    await cache.del(`items:detail:${id}`);

    return res.json({
      success: true,
      message: 'Item deleted by administrator.',
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List all claims for admin review
 * GET /api/admin/claims
 */
async function listClaims(req, res, next) {
  try {
    const { status } = req.query;
    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const claims = await Claim.findAll({ status });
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
 * List all moderation reports for admin
 * GET /api/admin/reports
 */
async function listReports(req, res, next) {
  try {
    const { status } = req.query;
    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const reports = await Report.findAll({ status });
    return res.json({
      success: true,
      count: reports.length,
      data: reports,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List all registered users for admin
 * GET /api/admin/users
 */
async function listUsers(req, res, next) {
  try {
    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const result = await db.query(`
      SELECT 
        u.id, u.name, u.email, u.role, u.created_at,
        COUNT(DISTINCT i.id)::int AS items_count,
        COUNT(DISTINCT c.id)::int AS claims_count
      FROM users u
      LEFT JOIN items i ON i.user_id = u.id
      LEFT JOIN claims c ON c.user_id = u.id
      GROUP BY u.id
      ORDER BY u.created_at DESC;
    `);

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Update a user's role (Admin only)
 * PATCH /api/admin/users/:id/role
 */
async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const targetRole = String(req.body?.role || '').toUpperCase();

    if (!['STUDENT', 'ADMIN'].includes(targetRole)) {
      return res.status(400).json({
        success: false,
        error: "Role must be either 'STUDENT' or 'ADMIN'.",
      });
    }

    if (parseInt(id, 10) === req.user.id && targetRole !== 'ADMIN') {
      return res.status(400).json({
        success: false,
        error: 'You cannot demote your own administrator account.',
      });
    }

    const result = await db.query(
      `UPDATE users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING id, name, email, role, created_at;`,
      [targetRole, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    return res.json({
      success: true,
      message: `User role updated to ${targetRole}.`,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getOverview,
  listItems,
  updateItemStatus,
  deleteItem,
  listClaims,
  listReports,
  listUsers,
  updateUserRole,
};

