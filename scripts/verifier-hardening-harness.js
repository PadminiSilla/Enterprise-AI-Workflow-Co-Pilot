const fs = require('fs');
const http = require('http');
const path = require('path');
const { ROOT } = require('./platform-utils');
const { classifyExistingFailureForHarness } = require('./zero-trust-localhost-verification');

const PORT = Number(process.env.HARNESS_PORT || 3000);
const OUT = path.join(ROOT, 'verification-results', 'verifier-hardening-harness.json');
let resetInjected = false;

const server = http.createServer((req, res) => {
  if (!resetInjected && req.headers.host === `localhost:${PORT}`) {
    resetInjected = true;
    req.socket.destroy();
    return;
  }

  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('ok');
});

async function main() {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, '0.0.0.0', resolve);
  });

  const evidence = await classifyExistingFailureForHarness(`http://localhost:${PORT}`);
  const frontend = evidence.classification.serviceResults.find((result) => result.service === 'frontend');
  const result = {
    scenario: 'verifier classifies one localhost socket hang up with active listener and alternate loopback success',
    port: PORT,
    resetInjected,
    verifierClassification: evidence.classification,
    checks: evidence.checks,
    dnsResolution: evidence.dnsResolution,
    listenerEvidence: evidence.listeners,
    processOwners: evidence.processOwners,
    expectedClassification: 'monitor_error',
    expectedPlatformFailure: false,
    passed: resetInjected
      && frontend
      && frontend.classification === 'monitor_error'
      && evidence.platformFailure === false,
  };

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
  await new Promise((resolve) => server.close(resolve));
  process.exit(result.passed ? 0 : 1);
}

main().catch(async (error) => {
  try {
    await new Promise((resolve) => server.close(resolve));
  } catch {}
  console.error(error.stack || error.message);
  process.exit(1);
});
