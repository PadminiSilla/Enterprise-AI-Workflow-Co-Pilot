const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const out = path.join(ROOT, 'test-results', 'live-validation');
fs.mkdirSync(out, { recursive: true });

function post(pathname) {
  return new Promise((resolve) => {
    const options = { method: 'POST', hostname: 'localhost', port: 8080, path: `/api/v1/demo/golden-path/${pathname}`, timeout: 5000 };
    const req = http.request(options, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', (e) => resolve({ error: e.message }));
    req.end();
  });
}

async function run() {
  const steps = ['authenticate','open-copilot','generate-workflow','load-builder','save-workflow','publish-marketplace','execute-workflow','runtime-processing','event-bus','observability','memory','planning','copilot-summary'];
  const log = [];
  for (const s of steps) {
    // eslint-disable-next-line no-await-in-loop
    const r = await post(s);
    log.push({ step: s, result: r });
    fs.writeFileSync(path.join(out, `golden-${s}.json`), JSON.stringify(r, null, 2));
  }
  fs.writeFileSync(path.join(out, 'golden-path-log.json'), JSON.stringify(log, null, 2));
  console.log('golden path run complete');
}

run();
