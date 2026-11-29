const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'campus_lost_found',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 3000,
});

pool.on('error', (err) => {
  console.warn('[Claim Service - DB Warning]:', err.message);
});

async function checkDbConnection() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW() as current_time, current_database() as database');
    client.release();
    return {
      connected: true,
      database: result.rows[0].database,
      timestamp: result.rows[0].current_time,
    };
  } catch (error) {
    return {
      connected: false,
      database: process.env.DB_NAME || 'campus_lost_found',
      error: error.message,
    };
  }
}

module.exports = {
  pool,
  query: (text, params) => pool.query(text, params),
  checkDbConnection,
};
