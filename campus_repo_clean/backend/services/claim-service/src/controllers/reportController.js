const db = require('../config/db');
const Report = require('../models/Report');

/**
 * Create a moderation report against an item
 * POST /api/reports
 */
async function createReport(req, res, next) {
  try {
    const itemId = parseInt(req.body.itemId ?? req.params.id, 10);
    const { reason } = req.body;
    const userId = req.user.id;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const itemCheck = await db.query('SELECT id FROM items WHERE id = $1;', [itemId]);
    if (itemCheck.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Item not found.' });
    }

    const duplicate = await db.query(
      `SELECT id FROM reports WHERE item_id = $1 AND user_id = $2 AND status = 'OPEN';`,
      [itemId, userId]
    );
    if (duplicate.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: 'You already have an open report on this item.',
      });
    }

    const created = await Report.create({ itemId, userId, reason });

    return res.status(201).json({
      success: true,
      message: 'Report filed successfully. Proctor team will review.',
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * List all reports (Admin only)
 * GET /api/reports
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
 * Resolve or reopen report status (Admin only)
 * PATCH /api/reports/:id
 */
async function resolveReport(req, res, next) {
  try {
    const { id } = req.params;
    const { status = 'RESOLVED' } = req.body;

    const dbStatus = await db.checkDbConnection();
    if (!dbStatus.connected) {
      return res.status(503).json({ success: false, message: 'Database unreachable.' });
    }

    const updated = await Report.updateStatus(id, status);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Report not found.' });
    }

    return res.json({
      success: true,
      message: `Report marked as ${updated.status}.`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createReport,
  listReports,
  resolveReport,
};
