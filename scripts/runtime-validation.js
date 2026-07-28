const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');
const { ROOT, writeJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const REPORT_FILE = path.join(REPORT_DIR, 'runtime-validation.json');
const checks = [];

function request(url, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method, timeout: 5000, headers: { 'content-type': 'application/json' } }, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(`${method} ${url} failed: ${res.statusCode}`));
        } else {
          resolve(body ? JSON.parse(body) : {});
        }
      });
    });
    req.on('timeout', () => req.destroy(new Error(`timeout: ${method} ${url}`)));
    req.on('error', reject);
    if (method !== 'GET') req.write('{}');
    req.end();
  });
}

async function record(name, fn) {
  const startedAt = Date.now();
  try {
    const evidence = await fn();
    checks.push({ name, ok: true, status: 'passed', durationMs: Date.now() - startedAt, evidence });
    console.log(`passed: ${name}`);
  } catch (error) {
    checks.push({ name, ok: false, status: 'failed', durationMs: Date.now() - startedAt, error: error.message });
    console.error(`failed: ${name}: ${error.message}`);
  }
}

function startGateway() {
  const child = spawn(process.execPath, ['scripts/mock-api-gateway.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: '8080' },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  child.stdout.on('data', (chunk) => process.stdout.write(`[mock-api] ${chunk}`));
  child.stderr.on('data', (chunk) => process.stderr.write(`[mock-api] ${chunk}`));
  return child;
}

async function waitForHealth() {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    try {
      await request('http://localhost:8080/health');
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error('mock API gateway did not become healthy');
}

async function main() {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const gateway = startGateway();
  try {
    await record('API health check', async () => {
      await waitForHealth();
      return 'http://localhost:8080/health returned success';
    });
    await record('Golden Path execution', async () => {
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
      let dataset = await request('http://localhost:8080/api/v1/demo/golden-path');
      for (const action of requiredActions) {
        dataset = await request(`http://localhost:8080/api/v1/demo/golden-path/${action}`, 'POST');
      }
      const completed = dataset.steps.filter((step) => step.status === 'complete').length;
      if (completed !== 13) throw new Error(`Expected 13 completed steps, got ${completed}`);
      return '13 Golden Path steps completed';
    });
    await record('Copilot validation', async () => {
      const dataset = await request('http://localhost:8080/api/v1/demo/golden-path');
      if (!dataset.summary) throw new Error('missing Copilot summary');
      return 'Copilot summary available';
    });
    await record('Marketplace validation', async () => {
      const dataset = await request('http://localhost:8080/api/v1/demo/golden-path');
      if (!dataset.marketplace || !dataset.marketplace.listingId) throw new Error('missing marketplace listing');
      return `Marketplace listing ${dataset.marketplace.listingId} available`;
    });
    await record('Workspace validation', async () => {
      const workspace = await request('http://localhost:8080/api/v1/workspace');
      if (!workspace.organization || !workspace.projects || !workspace.members) throw new Error('missing workspace state');
      return `${workspace.projects.length} workspace projects available`;
    });
    await record('Memory validation', async () => {
      const dataset = await request('http://localhost:8080/api/v1/demo/golden-path');
      if (!dataset.memories || dataset.memories.length < 3) throw new Error('expected at least 3 memory records');
      return `${dataset.memories.length} memory records available`;
    });
  } finally {
    gateway.kill();
  }

  const failed = checks.filter((check) => !check.ok);
  const report = {
    generatedAt: new Date().toISOString(),
    status: failed.length ? 'failed' : 'passed',
    checks,
  };
  writeJson(REPORT_FILE, report);
  console.log(`runtime validation ${report.status}`);
  console.log(`report: ${path.relative(ROOT, REPORT_FILE)}`);
  if (failed.length) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
