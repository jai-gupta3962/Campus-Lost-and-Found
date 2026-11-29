const Redis = require('ioredis');

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
const DEFAULT_TTL = parseInt(process.env.REDIS_TTL || '300', 10);

let redisClient = null;
let isConnected = false;

try {
  redisClient = new Redis({
    host: REDIS_HOST,
    port: REDIS_PORT,
    connectTimeout: 2000,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => {
      // Do not endlessly retry in offline dev mode
      if (times > 3) return null;
      return Math.min(times * 300, 2000);
    },
    lazyConnect: true,
    enableOfflineQueue: false,
  });

  redisClient.on('connect', () => {
    isConnected = true;
    console.log('[Item Service] Redis cache connected successfully.');
  });

  redisClient.on('error', (err) => {
    isConnected = false;
  });

  // Attempt initial non-blocking connection
  redisClient.connect().catch(() => {
    // Suppress unhandled rejection in offline dev
    isConnected = false;
  });
} catch (error) {
  isConnected = false;
}

async function get(key) {
  if (!isConnected || !redisClient) return null;
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    return null;
  }
}

async function set(key, value, ttl = DEFAULT_TTL) {
  if (!isConnected || !redisClient) return false;
  try {
    const serialized = JSON.stringify(value);
    await redisClient.set(key, serialized, 'EX', ttl);
    return true;
  } catch (err) {
    return false;
  }
}

async function del(pattern) {
  if (!isConnected || !redisClient) return false;
  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
    return true;
  } catch (err) {
    return false;
  }
}

async function checkRedisConnection() {
  if (!redisClient) {
    return { connected: false, message: 'Redis client not initialized' };
  }
  try {
    const pong = await redisClient.ping();
    return { connected: pong === 'PONG', host: REDIS_HOST, port: REDIS_PORT };
  } catch (err) {
    return { connected: false, host: REDIS_HOST, port: REDIS_PORT, error: err.message };
  }
}

module.exports = {
  get,
  set,
  del,
  checkRedisConnection,
  redisClient,
};
