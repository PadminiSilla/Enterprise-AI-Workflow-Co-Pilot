const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const out = path.join(ROOT, 'test-results', 'live-validation');
fs.mkdirSync(out, { recursive: true });

const base = 'http://localhost:8080';
const endpoints = ['/health', '/health/ready', '/ready', '/metrics'];

function get(url) {
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 5000 }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve({ url, status: res.statusCode, body });
      });
    });
    req.on('error', (err) => resolve({ url, error: err.message }));
  });
}

(async () => {
  const results = [];
  for (const e of endpoints) {
    const url = new URL(e, base).toString();
    // eslint-disable-next-line no-await-in-loop
    const r = await get(url);
    results.push(r);
    fs.writeFileSync(path.join(out, `backend-${e.replace(/[^a-z0-9]/gi,'_')}.json`), JSON.stringify(r, null, 2));
  }
  fs.writeFileSync(path.join(out, 'backend-report.json'), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  console.log('backend checks written to', out);
})();
