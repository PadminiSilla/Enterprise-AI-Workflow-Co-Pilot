const dns = require('dns');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT } = require('./platform-utils');

const args = new Set(process.argv.slice(2));
const stabilityMs = Number(process.env.STARTUP_STABILITY_MS || (args.has('--quick') ? 0 : 60000));
const timeoutMs = Number(process.env.STARTUP_HTTP_TIMEOUT_MS || 5000);
const reportPath = path.join(ROOT, 'docs', 'reports', 'startup-validation.json');

const targets = [
  { name: 'frontend-localhost', url: 'http://localhost:3000', expectedStatus: 200 },
  { name: 'frontend-ipv4', url: 'http://127.0.0.1:3000', expectedStatus: 200 },
  { name: 'api-localhost', url: 'http://localhost:8080/health', expectedStatus: 200 },
  { name: 'api-ipv4', url: 'http://127.0.0.1:8080/health', expectedStatus: 200 },
];

function exec(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    cwd: ROOT,
    timeout: options.timeout || 10000,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const output = result.stdout && result.stdout.length > 0 ? result.stdout : result.stderr;
  if (!output || output.length === 0) return result.error ? result.error.message : '';
  const utf8 = output.toString('utf8');
  return (utf8.includes('\u0000') ? output.toString('utf16le') : utf8).trim();
}

function httpCheck(target) {
  return new Promise((resolve) => {
    const started = Date.now();
    const req = http.get(target.url, { timeout: timeoutMs }, (res) => {
      res.resume();
      res.on('end', () => {
        resolve({
          ...target,
          ok: res.statusCode === target.expectedStatus,
          statusCode: res.statusCode,
          elapsedMs: Date.now() - started,
        });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (error) => {
      resolve({
        ...target,
        ok: false,
        error: error.message,
        elapsedMs: Date.now() - started,
      });
    });
  });
}

function getListeners() {
  if (process.platform === 'win32') {
    const script = [
      "$items = Get-NetTCPConnection -LocalPort 3000,8080 -ErrorAction SilentlyContinue |",
      "Select-Object LocalAddress,LocalPort,State,OwningProcess,CreationTime;",
      "$items | ConvertTo-Json -Depth 4",
    ].join(' ');
    const output = exec('powershell.exe', ['-NoProfile', '-Command', script]);
    if (!output) return [];
    try {
      const parsed = JSON.parse(output);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [{ raw: output }];
    }
  }
  const output = exec('sh', ['-lc', "ss -ltnp '( sport = :3000 or sport = :8080 )' 2>/dev/null || netstat -ltnp 2>/dev/null | grep -E ':(3000|8080)' || true"]);
  return output ? output.split(/\r?\n/).map((line) => ({ raw: line })) : [];
}

function getProcessOwners(listeners) {
  const pids = [...new Set(listeners.map((item) => item.OwningProcess).filter(Boolean))];
  if (process.platform !== 'win32') return pids.map((pid) => ({ pid }));
  return pids.map((pid) => {
    const script = `Get-CimInstance Win32_Process -Filter "ProcessId=${pid}" | Select-Object ProcessId,Name,CommandLine,CreationDate | ConvertTo-Json -Depth 3`;
    const output = exec('powershell.exe', ['-NoProfile', '-Command', script]);
    try {
      return JSON.parse(output);
    } catch {
      return { ProcessId: pid, raw: output };
    }
  });
}

function resolveLocalhostAsync() {
  return new Promise((resolve) => {
    dns.lookup('localhost', { all: true }, (error, addresses) => {
      if (error) resolve({ error: error.message, addresses: [] });
      else resolve({ addresses });
    });
  });
}

function runtimeEnvironment() {
  const dockerVersion = exec('docker', ['--version']);
  const dockerPs = exec('docker', ['ps', '--format', 'table {{.Names}}\t{{.Status}}\t{{.Ports}}']);
  const wslStatus = process.platform === 'win32' ? exec('wsl.exe', ['--status']) : '';
  const devContainer = Boolean(process.env.DEVCONTAINER || process.env.REMOTE_CONTAINERS || process.env.CODESPACES);
  return {
    host: os.hostname(),
    platform: process.platform,
    release: os.release(),
    cwd: ROOT,
    inferredRuntime: devContainer ? 'Dev Container or remote container' : process.platform === 'win32' ? 'Native Windows host' : 'Native host',
    dockerAvailable: dockerVersion.includes('Docker version'),
    dockerVersion,
    dockerPs,
    wslStatus,
    proxyEnvironment: Object.fromEntries(
      Object.entries(process.env).filter(([key]) => /^(HTTP_PROXY|HTTPS_PROXY|NO_PROXY|ALL_PROXY)$/i.test(key)),
    ),
  };
}

async function sample() {
  const listeners = getListeners();
  return {
    checkedAt: new Date().toISOString(),
    localhostResolution: await resolveLocalhostAsync(),
    listeners,
    processOwners: getProcessOwners(listeners),
    checks: await Promise.all(targets.map(httpCheck)),
  };
}

async function main() {
  const initial = await sample();
  let final = initial;
  if (stabilityMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, stabilityMs));
    final = await sample();
  }

  const report = {
    generatedAt: new Date().toISOString(),
    stabilityMs,
    runtime: runtimeEnvironment(),
    initial,
    final,
  };
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);

  const failed = final.checks.filter((check) => !check.ok);
  const ports = new Set(final.listeners
    .filter((item) => String(item.State).toLowerCase() === 'listen' || Number(item.State) === 2)
    .map((item) => Number(item.LocalPort)));
  for (const port of [3000, 8080]) {
    if (!ports.has(port)) failed.push({ name: `listener-${port}`, error: `Port ${port} is not listening` });
  }

  console.log(`Startup validation report: ${path.relative(ROOT, reportPath)}`);
  for (const check of final.checks) {
    console.log(`${check.ok ? 'PASS' : 'FAIL'} ${check.name} ${check.url} ${check.statusCode || check.error}`);
  }

  if (failed.length > 0) {
    console.error('Startup validation failed:');
    for (const failure of failed) console.error(`- ${failure.name}: ${failure.error || failure.statusCode}`);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
