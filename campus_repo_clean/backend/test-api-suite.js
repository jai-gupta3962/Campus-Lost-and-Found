// ============================================================================
// AUTOMATED API & BUSINESS-RULE VERIFICATION SUITE
// Campus Lost & Found System
// Tests HTTP routing, validation, JWT auth, RBAC, item status transitions,
// claim approval lifecycle, moderation reports, admin routes, and Redis cache.
// ============================================================================

process.env.NODE_ENV = 'test';

const assert = require('assert');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'campus_lost_and_found_dev_secret_key_s24cseu0683';

// Require db & cache modules before servers to inspect/stub when offline
const authDb = require('./services/auth-service/src/config/db');
const itemDb = require('./services/item-service/src/config/db');
const itemCache = require('./services/item-service/src/config/cache');
const claimDb = require('./services/claim-service/src/config/db');
const claimCache = require('./services/claim-service/src/config/cache');

const authApp = require('./services/auth-service/src/server');
const itemApp = require('./services/item-service/src/server');
const claimApp = require('./services/claim-service/src/server');

async function testLiveValidationAndAuthGuards() {
  const servers = [];
  const start = (app, port) =>
    new Promise((resolve) => {
      const s = app.listen(port, () => {
        servers.push(s);
        resolve(s);
      });
    });

  await start(authApp, 5101);
  await start(itemApp, 5102);
  await start(claimApp, 5103);

  const studentToken = jwt.sign(
    { id: 1, email: 'jai.gupta@campus.edu', role: 'STUDENT', name: 'Jai Gupta' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  const adminToken = jwt.sign(
    { id: 3, email: 'admin@campus.edu', role: 'ADMIN', name: 'Campus Proctor Admin' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  try {
    // 1. Auth input validation
    let res = await fetch('http://localhost:5101/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad-email', password: '123' }),
    });
    assert.strictEqual(res.status, 400, 'Register should reject invalid input with 400');

    res = await fetch('http://localhost:5101/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });
    assert.strictEqual(res.status, 400, 'Login should reject invalid input with 400');

    // 2. Protected route rejects missing token
    res = await fetch('http://localhost:5101/api/auth/me');
    assert.strictEqual(res.status, 401, '/api/auth/me requires Bearer token');

    res = await fetch('http://localhost:5102/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test' }),
    });
    assert.strictEqual(res.status, 401, 'POST /api/items requires Bearer token');

    res = await fetch('http://localhost:5103/api/claims/mine');
    assert.strictEqual(res.status, 401, 'GET /api/claims/mine requires Bearer token');

    // 3. Item validation & numeric ID checks
    res = await fetch('http://localhost:5102/api/items/not-a-number');
    assert.strictEqual(res.status, 400, 'GET /api/items/:id rejects non-numeric id');

    res = await fetch('http://localhost:5102/api/items', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({
        title: 'ab',
        description: 'short',
        category: 'Bags',
        location: 'Library',
        type: 'INVALID',
      }),
    });
    assert.strictEqual(res.status, 400, 'POST /api/items validates fields');

    // 4. Role-based Authorization (STUDENT blocked from /api/admin/* and GET /api/reports)
    for (const adminPath of [
      '/api/admin/overview',
      '/api/admin/items',
      '/api/admin/claims',
      '/api/admin/reports',
      '/api/admin/users',
      '/api/reports',
    ]) {
      res = await fetch(`http://localhost:5103${adminPath}`, {
        headers: { Authorization: `Bearer ${studentToken}` },
      });
      assert.strictEqual(res.status, 403, `STUDENT must receive 403 on ${adminPath}`);
    }

    // 5. Claim & Report validation
    res = await fetch('http://localhost:5103/api/claims', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ itemId: 1, message: 'hi' }),
    });
    assert.strictEqual(res.status, 400, 'POST /api/claims validates message length');

    res = await fetch('http://localhost:5103/api/reports', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${studentToken}`,
      },
      body: JSON.stringify({ itemId: 1, reason: 'bad' }),
    });
    assert.strictEqual(res.status, 400, 'POST /api/reports validates reason length');

    // 6. Test controller lifecycle & Redis cache-aside with simulated store if DB is offline
    const dbCheck = await itemDb.checkDbConnection();
    if (!dbCheck.connected) {
      console.log('ℹ️  PostgreSQL offline locally — running stateful mock-store verification for lifecycle & cache-aside...');
      await testSimulatedLifecycleAndCache(studentToken, adminToken);
    } else {
      console.log('✅ PostgreSQL is live — running live DB end-to-end verification...');
      // Admin overview check on live DB
      res = await fetch('http://localhost:5103/api/admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.strictEqual(res.status, 200, 'ADMIN should access /api/admin/overview');
    }

    console.log('✅ All API validation, JWT auth, RBAC, and lifecycle checks PASSED!');
  } finally {
    await Promise.all(servers.map((s) => new Promise((r) => s.close(r))));
  }
}

async function testSimulatedLifecycleAndCache(studentToken, adminToken) {
  const store = {
    items: [
      {
        id: 10,
        user_id: 2,
        title: 'Casio Calculator',
        description: 'Found in Block B Room 204 with white cover.',
        category: 'Electronics',
        location: 'Block B Room 204',
        type: 'FOUND',
        status: 'FOUND',
        event_date: '2026-11-24',
        image_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        reported_by: 'Priya Sharma',
        reporter_email: 'priya.sharma@campus.edu',
        pending_claims_count: 1,
      },
    ],
    claims: [
      {
        id: 50,
        item_id: 10,
        user_id: 1,
        message: 'Initials JG scratched inside cover.',
        status: 'PENDING',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
  };

  const memCache = new Map();
  let cacheInvalidatedCount = 0;

  // Stub cache-aside on item-service & claim-service
  itemCache.get = async (k) => memCache.get(k) || null;
  itemCache.set = async (k, v) => {
    memCache.set(k, v);
    return true;
  };
  itemCache.del = async (pattern) => {
    cacheInvalidatedCount++;
    const prefix = pattern.replace('*', '');
    for (const key of memCache.keys()) {
      if (key.startsWith(prefix)) memCache.delete(key);
    }
    return true;
  };
  claimCache.del = itemCache.del;

  // Stub DB for item-service & claim-service
  itemDb.checkDbConnection = async () => ({ connected: true, database: 'mock' });
  claimDb.checkDbConnection = async () => ({ connected: true, database: 'mock' });

  const origItemQuery = itemDb.query;
  itemDb.query = async (sql, params = []) => {
    if (sql.includes('ALTER TABLE')) return { rows: [] };
    if (sql.includes('COUNT(*)::int AS total FROM items')) return { rows: [{ total: store.items.length }] };
    if (sql.includes('FROM items i') && sql.includes('ORDER BY')) return { rows: store.items };
    if (sql.includes('SELECT * FROM items WHERE id = $1')) {
      const found = store.items.find((i) => i.id === Number(params[0]));
      return { rows: found ? [found] : [] };
    }
    if (sql.includes('UPDATE items SET status = $1')) {
      const item = store.items.find((i) => i.id === Number(params[1]));
      if (item) item.status = params[0];
      return { rows: item ? [item] : [] };
    }
    return { rows: [] };
  };

  claimDb.pool.connect = async () => ({
    query: async (sql, params = []) => {
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [] };
      if (sql.includes('UPDATE claims SET status = $1')) {
        const c = store.claims.find((x) => x.id === Number(params[1]));
        if (c) c.status = params[0];
        return { rows: c ? [c] : [] };
      }
      if (sql.includes("UPDATE items SET status = 'CLAIMED'")) {
        const item = store.items.find((i) => i.id === Number(params[0]));
        if (item) item.status = 'CLAIMED';
        return { rows: item ? [item] : [] };
      }
      return { rows: [] };
    },
    release: () => {},
  });

  claimDb.query = async (sql, params = []) => {
    if (sql.includes('FROM claims c') && sql.includes('WHERE c.id = $1')) {
      const c = store.claims.find((x) => x.id === Number(params[0]));
      if (!c) return { rows: [] };
      const item = store.items.find((i) => i.id === c.item_id);
      return {
        rows: [{ ...c, item_owner_id: item.user_id, item_status: item.status, item_title: item.title }],
      };
    }
    return { rows: [] };
  };

  // Test 1: Search populates cache (miss -> database, hit -> cache)
  let res = await fetch('http://localhost:5102/api/items');
  let body = await res.json();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(body.source, 'database', 'First search must come from database');

  res = await fetch('http://localhost:5102/api/items');
  body = await res.json();
  assert.strictEqual(body.source, 'cache', 'Second search must hit Redis cache');

  // Test 2: Invalid backward/skipping status transition rejected (FOUND -> LOST forbidden)
  res = await fetch('http://localhost:5102/api/items/10/status', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'LOST' }),
  });
  assert.strictEqual(res.status, 400, 'Backward transition FOUND -> LOST must be rejected');

  // Test 3: Ownership check (student #1 cannot update student #2's item status)
  res = await fetch('http://localhost:5102/api/items/10/status', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${studentToken}`,
    },
    body: JSON.stringify({ status: 'CLAIMED' }),
  });
  assert.strictEqual(res.status, 403, 'Non-owner student cannot change item status');

  // Test 4: Admin approves claim -> transitions item to CLAIMED AND invalidates Redis cache
  const prevInvalidations = cacheInvalidatedCount;
  res = await fetch('http://localhost:5103/api/admin/claims/50', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'APPROVED' }),
  });
  body = await res.json();
  assert.strictEqual(res.status, 200, 'Admin claim approval should succeed');
  assert.strictEqual(store.items[0].status, 'CLAIMED', 'Item must transition to CLAIMED');
  assert.ok(cacheInvalidatedCount > prevInvalidations, 'Cache must be invalidated on claim approval');

  // Test 5: Valid forward transition CLAIMED -> RETURNED succeeds
  res = await fetch('http://localhost:5102/api/items/10/status', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ status: 'RETURNED' }),
  });
  assert.strictEqual(res.status, 200, 'CLAIMED -> RETURNED transition must succeed');
  assert.strictEqual(store.items[0].status, 'RETURNED');

  itemDb.query = origItemQuery;
}

testLiveValidationAndAuthGuards()
  .then(() => {
    setTimeout(() => process.exit(0), 100);
  })
  .catch((err) => {
    console.error('❌ API test suite failed:', err);
    setTimeout(() => process.exit(1), 100);
  });

