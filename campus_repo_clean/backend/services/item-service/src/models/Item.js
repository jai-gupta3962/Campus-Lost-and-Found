const db = require('../config/db');

let columnsEnsured = false;

async function ensureSchemaColumns() {
  if (columnsEnsured) return;
  try {
    await db.query(`
      ALTER TABLE items ADD COLUMN IF NOT EXISTS event_date DATE DEFAULT CURRENT_DATE;
      ALTER TABLE items ADD COLUMN IF NOT EXISTS image_url TEXT;
    `);
    columnsEnsured = true;
  } catch (err) {
    // Non-fatal if DB is temporarily unreachable
  }
}

async function search({ q, category, location, type, status, userId, sort = 'newest', page = 1, limit = 12 }) {
  await ensureSchemaColumns();

  const conditions = [];
  const values = [];
  let paramIndex = 1;

  if (q) {
    conditions.push(`(i.title ILIKE $${paramIndex} OR i.description ILIKE $${paramIndex} OR i.location ILIKE $${paramIndex})`);
    values.push(`%${q.trim()}%`);
    paramIndex++;
  }

  if (category && category !== 'ALL') {
    conditions.push(`i.category ILIKE $${paramIndex}`);
    values.push(category.trim());
    paramIndex++;
  }

  if (location) {
    conditions.push(`i.location ILIKE $${paramIndex}`);
    values.push(`%${location.trim()}%`);
    paramIndex++;
  }

  if (type && type !== 'ALL') {
    conditions.push(`i.type = $${paramIndex}`);
    values.push(type.toUpperCase());
    paramIndex++;
  }

  if (status && status !== 'ALL') {
    conditions.push(`i.status = $${paramIndex}`);
    values.push(status.toUpperCase());
    paramIndex++;
  }

  if (userId) {
    conditions.push(`i.user_id = $${paramIndex}`);
    values.push(parseInt(userId, 10));
    paramIndex++;
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  let orderBy = 'i.created_at DESC';
  if (sort === 'oldest') orderBy = 'i.created_at ASC';
  else if (sort === 'title_asc' || sort === 'title') orderBy = 'i.title ASC';
  else if (sort === 'title_desc') orderBy = 'i.title DESC';

  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 12, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countQuery = `SELECT COUNT(*)::int AS total FROM items i ${whereClause};`;
  const countRes = await db.query(countQuery, values);
  const total = countRes.rows[0]?.total || 0;

  const dataQuery = `
    SELECT 
      i.id, i.title, i.description, i.category, i.location, 
      i.type, i.status, i.event_date, i.image_url, i.created_at, i.updated_at,
      u.id AS user_id, u.name AS reported_by, u.email AS reporter_email,
      (SELECT COUNT(*)::int FROM claims c WHERE c.item_id = i.id AND c.status = 'PENDING') AS pending_claims_count
    FROM items i
    JOIN users u ON i.user_id = u.id
    ${whereClause}
    ORDER BY ${orderBy}
    LIMIT $${paramIndex} OFFSET $${paramIndex + 1};
  `;

  const result = await db.query(dataQuery, [...values, safeLimit, offset]);
  const totalPages = Math.max(Math.ceil(total / safeLimit), 1);

  return {
    items: result.rows,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
  };
}

async function findById(id) {
  await ensureSchemaColumns();
  const query = `
    SELECT 
      i.id, i.title, i.description, i.category, i.location, 
      i.type, i.status, i.event_date, i.image_url, i.created_at, i.updated_at,
      u.id AS user_id, u.name AS reported_by, u.email AS reporter_email,
      (SELECT COUNT(*)::int FROM claims c WHERE c.item_id = i.id) AS total_claims_count,
      (SELECT COUNT(*)::int FROM claims c WHERE c.item_id = i.id AND c.status = 'PENDING') AS pending_claims_count
    FROM items i
    JOIN users u ON i.user_id = u.id
    WHERE i.id = $1;
  `;
  const result = await db.query(query, [id]);
  return result.rows[0] || null;
}

async function findRawById(id) {
  await ensureSchemaColumns();
  const result = await db.query('SELECT * FROM items WHERE id = $1;', [id]);
  return result.rows[0] || null;
}

async function create({ userId, title, description, category, location, type, eventDate, imageUrl }) {
  await ensureSchemaColumns();
  const itemType = type.toUpperCase();
  const initialStatus = itemType;

  const query = `
    INSERT INTO items (user_id, title, description, category, location, type, status, event_date, image_url)
    VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::date, CURRENT_DATE), $9)
    RETURNING *;
  `;
  const result = await db.query(query, [
    userId,
    title.trim(),
    description.trim(),
    category.trim(),
    location.trim(),
    itemType,
    initialStatus,
    eventDate || null,
    imageUrl || null,
  ]);
  return result.rows[0];
}

async function update(id, { title, description, category, location, type, eventDate, imageUrl }) {
  await ensureSchemaColumns();
  const query = `
    UPDATE items
    SET 
      title = COALESCE($1, title),
      description = COALESCE($2, description),
      category = COALESCE($3, category),
      location = COALESCE($4, location),
      type = COALESCE($5, type),
      event_date = COALESCE($6::date, event_date),
      image_url = CASE WHEN $7::boolean THEN $8 ELSE image_url END,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $9
    RETURNING *;
  `;
  const hasImageUpdate = imageUrl !== undefined;
  const result = await db.query(query, [
    title?.trim() ?? null,
    description?.trim() ?? null,
    category?.trim() ?? null,
    location?.trim() ?? null,
    type ? type.toUpperCase() : null,
    eventDate || null,
    hasImageUpdate,
    hasImageUpdate ? imageUrl : null,
    id,
  ]);
  return result.rows[0] || null;
}

async function updateStatus(id, status) {
  await ensureSchemaColumns();
  const result = await db.query(
    `UPDATE items SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *;`,
    [status, id]
  );
  return result.rows[0] || null;
}

async function remove(id) {
  await db.query('DELETE FROM items WHERE id = $1;', [id]);
}

async function getStats() {
  await ensureSchemaColumns();
  const summaryRes = await db.query(`
    SELECT
      COUNT(*)::int AS total_items,
      COUNT(*) FILTER (WHERE type = 'LOST')::int AS total_lost_type,
      COUNT(*) FILTER (WHERE type = 'FOUND')::int AS total_found_type,
      COUNT(*) FILTER (WHERE status = 'LOST')::int AS active_lost,
      COUNT(*) FILTER (WHERE status = 'FOUND')::int AS active_found,
      COUNT(*) FILTER (WHERE status = 'CLAIMED')::int AS claimed_count,
      COUNT(*) FILTER (WHERE status = 'RETURNED')::int AS returned_count
    FROM items;
  `);

  const categoriesRes = await db.query(`
    SELECT category, COUNT(*)::int AS count
    FROM items
    GROUP BY category
    ORDER BY count DESC, category ASC;
  `);

  const locationsRes = await db.query(`
    SELECT DISTINCT location
    FROM items
    ORDER BY location ASC;
  `);

  return {
    ...summaryRes.rows[0],
    categories: categoriesRes.rows,
    locations: locationsRes.rows.map((r) => r.location),
  };
}

module.exports = {
  ensureSchemaColumns,
  search,
  findById,
  findRawById,
  create,
  update,
  updateStatus,
  remove,
  getStats,
};

