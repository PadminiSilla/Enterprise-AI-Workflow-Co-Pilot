const http = require('http');

const endpoints = [
  ['Authentication', process.env.AUTH_HEALTH_URL || 'http://localhost:8101/health'],
  ['Authorization', process.env.AUTHZ_HEALTH_URL || 'http://localhost:8102/health'],
  ['Workflow Runtime', process.env.WORKFLOW_RUNTIME_HEALTH_URL || 'http://localhost:8120/health'],
  ['Workflow Compiler', process.env.WORKFLOW_COMPILER_HEALTH_URL || 'http://localhost:8121/health'],
  ['Event Bus', process.env.EVENT_BUS_HEALTH_URL || 'http://localhost:8110/health'],
  ['Agent Registry', process.env.AGENT_REGISTRY_HEALTH_URL || 'http://localhost:8111/health'],
  ['Collaboration', process.env.COLLABORATION_HEALTH_URL || 'http://localhost:8104/health'],
  ['Memory Layer', process.env.MEMORY_HEALTH_URL || 'http://localhost:8130/health'],
  ['Planning Optimization', process.env.PLANNING_OPT_HEALTH_URL || 'http://localhost:8140/health'],
  ['BFF Layer', process.env.BFF_HEALTH_URL || 'http://localhost:8080/health'],
  ['Enterprise Console', process.env.CONSOLE_HEALTH_URL || 'http://localhost:3000'],
];

function check(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 5000 }, (res) => {
      res.resume();
      resolve({ ok: res.statusCode >= 200 && res.statusCode < 500, status: res.statusCode });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (error) => resolve({ ok: false, error: error.message }));
  });
}

(async () => {
  let failed = 0;
  for (const [name, url] of endpoints) {
    const result = await check(url);
    const status = result.ok ? 'ok' : 'fail';
    console.log(`${status}\t${name}\t${url}\t${result.status || result.error || ''}`);
    if (!result.ok) failed += 1;
  }
  if (failed) process.exit(1);
})();
