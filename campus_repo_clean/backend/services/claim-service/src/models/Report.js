const db = require('../config/db');

async function create({ itemId, userId, reason }) {
  const result = await db.query(
    `INSERT INTO reports (item_id, user_id, reason, status)
     VALUES ($1, $2, $3, 'OPEN')
     RETURNING *;`,
    [itemId, userId, reason.trim()]
  );
  return result.rows[0];
}

async function findAll({ status } = {}) {
  let query = `
    SELECT 
      r.id, r.item_id, r.user_id, r.reason, r.status, r.created_at, r.updated_at,
      u.name AS reported_by, u.email AS reporter_email,
      i.title AS item_title, i.status AS item_status, i.type AS item_type, i.category AS item_category
    FROM reports r
    JOIN users u ON r.user_id = u.id
    JOIN items i ON r.item_id = i.id
  `;
  const params = [];
  if (status && status !== 'ALL') {
    query += ' WHERE r.status = $1';
    params.push(status.toUpperCase());
  }
  query += ' ORDER BY r.created_at DESC;';
  const result = await db.query(query, params);
  return result.rows;
}

async function updateStatus(id, status) {
  const result = await db.query(
    `UPDATE reports SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *;`,
    [status.toUpperCase(), id]
  );
  return result.rows[0] || null;
}

module.exports = {
  create,
  findAll,
  updateStatus,
};

