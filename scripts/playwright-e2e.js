const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const outDir = path.join(ROOT, 'test-results', 'playwright-e2e');
fs.mkdirSync(outDir, { recursive: true });

const routes = ['/', '/dashboard', '/workspace', '/copilot', '/marketplace', '/runtime', '/observability', '/billing', '/demo/executive'];
const baseUrl = 'http://localhost:3000';

// HTTP request helper
async function fetchRoute(url, followRedirects = true, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    let redirectCount = 0;

    const makeRequest = (urlStr) => {
      const urlObj = new URL(urlStr);
      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port,
        path: urlObj.pathname + urlObj.search,
        method: 'GET',
        timeout: 15000,
        headers: { 'User-Agent': 'E2E-Test-Bot/1.0' },
      };

      const req = client.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          const isRedirect = res.statusCode >= 300 && res.statusCode < 400;
          if (isRedirect && followRedirects && redirectCount < maxRedirects && res.headers.location) {
            redirectCount++;
            makeRequest(new URL(res.headers.location, urlStr).toString());
          } else {
            resolve({
              statusCode: res.statusCode,
              statusMessage: res.statusMessage,
              headers: res.headers,
              body: data,
              redirectCount,
              finalUrl: urlStr,
            });
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.abort();
        reject(new Error(`Request timeout after 15s: ${urlStr}`));
      });
      req.end();
    };

    makeRequest(url);
  });
}

async function runTests() {
  const results = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    routes: {},
    goldenPath: null,
    summary: null,
  };

  console.log('Starting HTTP-based E2E route validation...\n');

  // Test each route
  for (const route of routes) {
    console.log(`Testing route: ${route}`);
    const url = new URL(route, baseUrl).toString();
    const routeData = {
      route,
      url,
      status: null,
      statusMessage: null,
      redirectCount: 0,
      contentType: null,
      contentLength: null,
      hasContent: false,
      isHtml: false,
      errors: [],
    };

    try {
      const response = await fetchRoute(url, true, 5);
      routeData.status = response.statusCode;
      routeData.statusMessage = response.statusMessage;
      routeData.redirectCount = response.redirectCount;
      routeData.contentType = response.headers['content-type'];
      routeData.contentLength = response.body.length;
      routeData.hasContent = response.body.length > 100;
      routeData.isHtml = routeData.contentType && routeData.contentType.includes('text/html');

      // Check for common error indicators in HTML
      const body = response.body.toLowerCase();
      if (body.includes('error') && !body.includes('javascript')) {
        routeData.errors.push('Found "error" keyword in response');
      }
      if (body.includes('500') || body.includes('internal server error')) {
        routeData.errors.push('Possible 500 error in response');
      }
      if (body.includes('<!doctype html>') || body.includes('<html')) {
        routeData.hasValidHtmlStructure = true;
      }

      console.log(`  ✓ Status: ${response.statusCode} (${response.statusMessage})`);
    } catch (err) {
      routeData.errors.push(err.message);
      console.error(`  ✗ Error: ${err.message}`);
    }

    results.routes[route] = routeData;
  }

  // Golden Path simulation
  console.log('\nTesting Golden Path simulation (HTTP-based)...');
  const gpResult = {
    steps: [
      { step: 'Load Dashboard', url: `${baseUrl}/`, expectedStatus: 200 },
      { step: 'Access Workspace', url: `${baseUrl}/workspace`, expectedStatus: 200 },
      { step: 'Open Copilot', url: `${baseUrl}/copilot`, expectedStatus: 200 },
      { step: 'View Runtime', url: `${baseUrl}/runtime`, expectedStatus: 200 },
      { step: 'Check Observability', url: `${baseUrl}/observability`, expectedStatus: 200 },
    ],
    completedSteps: 0,
    failedSteps: 0,
  };

  for (const step of gpResult.steps) {
    try {
      const response = await fetchRoute(step.url);
      const isSuccess = response.statusCode === step.expectedStatus || (response.statusCode >= 200 && response.statusCode < 400);
      if (isSuccess) {
        step.status = 'PASS';
        step.actualStatus = response.statusCode;
        gpResult.completedSteps++;
        console.log(`  ✓ ${step.step}: ${response.statusCode}`);
      } else {
        step.status = 'FAIL';
        step.actualStatus = response.statusCode;
        gpResult.failedSteps++;
        console.log(`  ✗ ${step.step}: ${response.statusCode} (expected ${step.expectedStatus})`);
      }
    } catch (err) {
      step.status = 'ERROR';
      step.error = err.message;
      gpResult.failedSteps++;
      console.log(`  ✗ ${step.step}: ${err.message}`);
    }
  }

  results.goldenPath = gpResult;

  // Summary
  const routeCount = Object.keys(results.routes).length;
  const successfulRoutes = Object.values(results.routes).filter(r => r.status >= 200 && r.status < 400 && r.hasValidHtmlStructure).length;
  const routesWithErrors = Object.values(results.routes).filter(r => r.errors.length > 0).length;

  results.summary = {
    totalRoutes: routeCount,
    successfulRoutes,
    routesWithErrors,
    goldenPathCompletedSteps: gpResult.completedSteps,
    goldenPathFailedSteps: gpResult.failedSteps,
    readyForVercel: successfulRoutes === routeCount && gpResult.failedSteps === 0,
  };

  // Write results
  fs.writeFileSync(path.join(outDir, 'e2e-results.json'), JSON.stringify(results, null, 2));
  console.log('\n' + '='.repeat(60));
  console.log('E2E VALIDATION SUMMARY');
  console.log('='.repeat(60));
  console.log(`Routes Tested: ${routeCount}`);
  console.log(`Successful: ${successfulRoutes}`);
  console.log(`With Errors: ${routesWithErrors}`);
  console.log(`Golden Path Completed: ${gpResult.completedSteps}/${gpResult.steps.length}`);
  console.log(`READY FOR VERCEL: ${results.summary.readyForVercel ? 'YES' : 'NO'}`);
  console.log('='.repeat(60));
  console.log(`Results saved to: ${path.relative(ROOT, path.join(outDir, 'e2e-results.json'))}`);
}

runTests().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
