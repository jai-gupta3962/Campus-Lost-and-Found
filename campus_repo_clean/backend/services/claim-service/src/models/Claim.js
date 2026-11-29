const db = require('../config/db');

async function findByIdWithItem(id) {
  const query = `
    SELECT c.*, i.user_id AS item_owner_id, i.status AS item_status, i.title AS item_title
    FROM claims c
    JOIN items i ON c.item_id = i.id
    WHERE c.id = $1;
  `;
  const result = await db.query(query, [id]);
  return result.rows[0] || null;
}

async function findMine(userId) {
  const query = `
    SELECT 
      c.id, c.item_id, c.message, c.status, c.created_at, c.updated_at,
      i.title AS item_title, i.category AS item_category, i.location AS item_location,
      i.type AS item_type, i.status AS item_status, i.image_url AS item_image_url,
      i.event_date AS item_event_date,
      u.name AS item_owner_name
    FROM claims c
    JOIN items i ON c.item_id = i.id
    JOIN users u ON i.user_id = u.id
    WHERE c.user_id = $1
    ORDER BY c.created_at DESC;
  `;
  const result = await db.query(query, [userId]);
  return result.rows;
}

async function findByItem(itemId) {
  const query = `
    SELECT 
      c.id, c.item_id, c.message, c.status, c.created_at, c.updated_at,
      u.id AS claimant_id, u.name AS claimant_name, u.email AS claimant_email
    FROM claims c
    JOIN users u ON c.user_id = u.id
    WHERE c.item_id = $1
    ORDER BY c.created_at DESC;
  `;
  const result = await db.query(query, [itemId]);
  return result.rows;
}

async function findAll({ status } = {}) {
  let query = `
    SELECT 
      c.id, c.item_id, c.user_id, c.message, c.status, c.created_at, c.updated_at,
      claimant.name AS claimant_name, claimant.email AS claimant_email,
      i.title AS item_title, i.category AS item_category, i.location AS item_location,
      i.type AS item_type, i.status AS item_status,
      owner.id AS item_owner_id, owner.name AS item_owner_name
    FROM claims c
    JOIN users claimant ON c.user_id = claimant.id
    JOIN items i ON c.item_id = i.id
    JOIN users owner ON i.user_id = owner.id
  `;
  const params = [];
  if (status && status !== 'ALL') {
    query += ' WHERE c.status = $1';
    params.push(status.toUpperCase());
  }
  query += ' ORDER BY c.created_at DESC;';
  const result = await db.query(query, params);
  return result.rows;
}

async function create({ itemId, userId, message }) {
  const result = await db.query(
    `INSERT INTO claims (item_id, user_id, message, status)
     VALUES ($1, $2, $3, 'PENDING')
     RETURNING *;`,
    [itemId, userId, message.trim()]
  );
  return result.rows[0];
}

module.exports = {
  findByIdWithItem,
  findMine,
  findByItem,
  findAll,
  create,
};

