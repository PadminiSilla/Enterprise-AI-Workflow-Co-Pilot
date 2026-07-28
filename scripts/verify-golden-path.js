const http = require('http');

const base = process.env.GOLDEN_PATH_BASE_URL || 'http://localhost:8080';
const requiredActions = [
  'authenticate',
  'open-copilot',
  'generate-workflow',
  'load-builder',
  'save-workflow',
  'publish-marketplace',
  'execute-workflow',
  'runtime-processing',
  'event-bus',
  'observability',
  'memory',
  'planning',
  'copilot-summary',
];

function request(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request(`${base}${path}`, { method, timeout: 5000, headers: { 'content-type': 'application/json' } }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) reject(new Error(`${method} ${path} failed: ${res.statusCode}`));
        else resolve(body ? JSON.parse(body) : {});
      });
    });
    req.on('timeout', () => req.destroy(new Error(`timeout: ${method} ${path}`)));
    req.on('error', reject);
    if (method !== 'GET') req.write('{}');
    req.end();
  });
}

(async () => {
  await request('/health');
  let dataset = await request('/api/v1/demo/golden-path');
  if (!dataset.steps || dataset.steps.length !== 13) throw new Error('Golden path must expose 13 steps');
  for (const action of requiredActions) {
    dataset = await request(`/api/v1/demo/golden-path/${action}`, 'POST');
  }
  const completed = dataset.steps.filter((step) => step.status === 'complete').length;
  if (completed !== 13) throw new Error(`Expected 13 completed steps, got ${completed}`);
  if (dataset.execution.status !== 'succeeded') throw new Error('Execution did not succeed');
  if (dataset.events.length < 6) throw new Error('Expected lifecycle events');
  if (dataset.memories.length < 3) throw new Error('Expected memory writes');
  if (dataset.recommendations.length < 3) throw new Error('Expected planning recommendations');
  if (!dataset.summary.includes('golden path completed')) throw new Error('Expected final Copilot summary');
  console.log('Golden path verification passed');
})();
