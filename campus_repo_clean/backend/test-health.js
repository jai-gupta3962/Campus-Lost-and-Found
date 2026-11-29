// ============================================================================
// AUTOMATED TEST SUITE: HEALTH CHECKS & MICROSERVICES VERIFICATION
// Campus Lost & Found System
// ============================================================================

process.env.NODE_ENV = 'test';

const authApp = require('./services/auth-service/src/server');
const itemApp = require('./services/item-service/src/server');
const claimApp = require('./services/claim-service/src/server');

const SERVICES = [
  { name: 'Auth Service', app: authApp, port: 5001, routes: ['/', '/health', '/ready'] },
  { name: 'Item Service', app: itemApp, port: 5002, routes: ['/', '/health', '/ready', '/api/items'] },
  { name: 'Claim Service', app: claimApp, port: 5003, routes: ['/', '/health', '/ready'] },
];

async function runTests() {
  console.log('===============================================================');
  console.log('🧪 Starting Campus Lost & Found Microservices Health Tests');
  console.log('===============================================================\n');

  const runningServers = [];
  let allPassed = true;

  try {
    // 1. Start all three microservices
    for (const service of SERVICES) {
      await new Promise((resolve, reject) => {
        const server = service.app.listen(service.port, () => {
          console.log(`[STARTED] ${service.name} listening on port ${service.port}`);
          runningServers.push(server);
          resolve();
        });
        server.on('error', (err) => {
          if (err.code === 'EADDRINUSE') {
            console.log(`[INFO] Port ${service.port} already in use, testing existing instance.`);
            resolve();
          } else {
            reject(err);
          }
        });
      });
    }

    console.log('\n---------------------------------------------------------------');
    console.log('🔍 Executing HTTP Probes & Health Checks:');
    console.log('---------------------------------------------------------------\n');

    // 2. Test endpoints for each service
    for (const service of SERVICES) {
      console.log(`>>> Testing ${service.name} (http://localhost:${service.port}) <<<`);
      for (const route of service.routes) {
        const url = `http://localhost:${service.port}${route}`;
        try {
          const res = await fetch(url);
          const data = await res.json();
          console.log(`  ✅ GET ${route} -> Status: ${res.status} ${res.statusText}`);
          console.log(`     Response: ${JSON.stringify(data).slice(0, 110)}...`);
        } catch (err) {
          allPassed = false;
          console.error(`  ❌ GET ${route} -> FAILED: ${err.message}`);
        }
      }
      console.log('');
    }

    console.log('===============================================================');
    if (allPassed) {
      console.log('🎉 ALL MICROSERVICES ARE OPERATIONAL AND HEALTH-CHECKS PASSED!');
    } else {
      console.log('⚠️ Some probes encountered errors.');
    }
    console.log('===============================================================');
  } catch (error) {
    console.error('Fatal test error:', error);
    allPassed = false;
  } finally {
    // Gracefully close servers
    await Promise.all(
      runningServers.map(
        (server) =>
          new Promise((resolve) => {
            server.close(() => resolve());
          })
      )
    );
    // Allow lingering network sockets to settle
    setTimeout(() => {
      process.exit(allPassed ? 0 : 1);
    }, 200);
  }
}

runTests();
