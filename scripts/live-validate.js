const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const outDir = path.join(ROOT, 'test-results', 'live-validation');
fs.mkdirSync(outDir, { recursive: true });

const routes = ['/', '/dashboard', '/workspace', '/copilot', '/marketplace', '/runtime', '/observability', '/billing', '/demo/executive'];
const host = process.env.HOSTNAME_FOR_VALIDATE || 'http://localhost:3000';

async function httpFetch(route) {
  const url = new URL(route, host).toString();
  return new Promise((resolve) => {
    const req = http.get(url, { timeout: 10000 }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const body = Buffer.concat(chunks).toString('utf8');
        const file = path.join(outDir, `${route.replace(/[^a-z0-9]/gi,'_') || 'root'}.html`);
        fs.writeFileSync(file, body);
        resolve({ route, url, status: res.statusCode, file });
      });
    });
    req.on('error', (err) => resolve({ route, url, error: err.message }));
  });
}

async function runHttpChecks() {
  const results = [];
  for (const r of routes) {
    // eslint-disable-next-line no-await-in-loop
    const res = await httpFetch(r);
    results.push(res);
  }
  fs.writeFileSync(path.join(outDir, 'http-results.json'), JSON.stringify(results, null, 2));
  return results;
}

async function runPlaywrightChecks() {
  let pw;
  try {
    pw = require('playwright');
  } catch (e) {
    console.warn('Playwright not available, skipping browser checks.');
    return null;
  }

  const browser = await pw.chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const results = [];
  for (const r of routes) {
    const url = new URL(r, host).toString();
    const page = await context.newPage();
    const consoleMsgs = [];
    const networkFailures = [];
    page.on('console', (msg) => consoleMsgs.push({ type: msg.type(), text: msg.text() }));
    page.on('requestfailed', (req) => networkFailures.push({ url: req.url(), failure: req.failure() }));
    try {
      const res = await page.goto(url, { timeout: 30000, waitUntil: 'networkidle' });
      const status = res ? res.status() : null;
      const screenshot = path.join(outDir, `${r.replace(/[^a-z0-9]/gi,'_') || 'root'}.png`);
      await page.screenshot({ path: screenshot, fullPage: true });
      const html = await page.content();
      const htmlFile = path.join(outDir, `${r.replace(/[^a-z0-9]/gi,'_') || 'root'}.html`);
      fs.writeFileSync(htmlFile, html);
      results.push({ route: r, url, status, screenshot, htmlFile, consoleMsgs, networkFailures });
    } catch (err) {
      results.push({ route: r, url, error: err.message, consoleMsgs, networkFailures });
    } finally {
      await page.close();
    }
  }
  await browser.close();
  fs.writeFileSync(path.join(outDir, 'playwright-results.json'), JSON.stringify(results, null, 2));
  return results;
}

(async () => {
  const httpRes = await runHttpChecks();
  const pwRes = await runPlaywrightChecks();
  const report = { generatedAt: new Date().toISOString(), host, httpRes, pwRes };
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
  console.log('Live validation complete. Results in', outDir);
})();
