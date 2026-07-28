const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { ROOT, packageManagerCommand, packageManagerArgs, packageManagerEnv } = require('./platform-utils');

const args = new Set(process.argv.slice(2));
const skipInstall = args.has('--skip-install');
const skipInfra = args.has('--skip-infra');
const withProxy = args.has('--proxy');
const noOpen = args.has('--no-open');
const pm = packageManagerCommand();
const children = [];
const logDir = path.join(ROOT, 'test-results', 'runtime');
fs.mkdirSync(logDir, { recursive: true });

function hasCommand(command, versionArg = ['--version']) {
  const result = spawnSync(command, versionArg, { stdio: 'ignore', shell: process.platform === 'win32' });
  return result.status === 0;
}

function spawnManaged(label, command, commandArgs, options = {}) {
  console.log(`Starting ${label}...`);
  const safeLabel = label.replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
  const stdoutLog = path.join(logDir, `${safeLabel}.stdout.log`);
  const stderrLog = path.join(logDir, `${safeLabel}.stderr.log`);
  const stdoutStream = fs.createWriteStream(stdoutLog, { flags: 'a' });
  const stderrStream = fs.createWriteStream(stderrLog, { flags: 'a' });
  const child = spawn(command, commandArgs, {
    cwd: options.cwd || ROOT,
    env: { ...process.env, ...options.env },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32' && /\.cmd$/i.test(command),
  });
  console.log(`  logs: ${path.relative(ROOT, stdoutLog)}, ${path.relative(ROOT, stderrLog)}`);
  child.stdout.on('data', (chunk) => {
    stdoutStream.write(chunk);
    process.stdout.write(`[${label}] ${chunk}`);
  });
  child.stderr.on('data', (chunk) => {
    stderrStream.write(chunk);
    process.stderr.write(`[${label}] ${chunk}`);
  });
  child.on('exit', (code) => {
    stdoutStream.end();
    stderrStream.end();
    if (!shuttingDown && code !== 0) console.error(`${label} exited with code ${code}`);
  });
  children.push(child);
  return child;
}

function run(label, command, commandArgs, options = {}) {
  console.log(`Running ${label}...`);
  const result = spawnSync(command, commandArgs, {
    cwd: options.cwd || ROOT,
    stdio: 'inherit',
    shell: process.platform === 'win32' && /\.cmd$/i.test(command),
    env: { ...process.env, ...options.env },
    timeout: options.timeoutMs,
  });
  if (result.status !== 0) throw new Error(`${label} failed`);
}

function waitForHttp(url, timeoutMs = 120000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    function attempt() {
      const req = http.get(url, { timeout: 3000 }, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) return resolve();
        retry();
      });
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', retry);
    }
    function retry() {
      if (Date.now() - started > timeoutMs) reject(new Error(`Timed out waiting for ${url}`));
      else setTimeout(attempt, 1500);
    }
    attempt();
  });
}

function cleanFrontendRuntimeCache() {
  const nextDir = path.join(ROOT, 'frontend', 'apps', 'enterprise-console', '.next');
  if (!fs.existsSync(nextDir)) return;
  console.log(`Removing stale frontend runtime cache: ${path.relative(ROOT, nextDir)}`);
  fs.rmSync(nextDir, { recursive: true, force: true });
}

function validateStartup() {
  const result = spawnSync(process.execPath, ['scripts/startup-validation.js'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, STARTUP_STABILITY_MS: process.env.STARTUP_STABILITY_MS || '60000' },
  });
  if (result.status !== 0) throw new Error('startup validation failed');
}

function openBrowser(url) {
  if (noOpen) return;
  try {
    if (process.platform === 'win32') {
      spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    console.warn(`Open ${url} in your browser.`);
  }
}

let shuttingDown = false;
function shutdown() {
  shuttingDown = true;
  for (const child of children) child.kill();
}
process.on('SIGINT', () => {
  shutdown();
  process.exit(0);
});
process.on('SIGTERM', () => {
  shutdown();
  process.exit(0);
});

(async () => {
  console.log('Validating local platform environment...');
  run('bootstrap preflight', process.execPath, ['scripts/bootstrap.js', '--check']);

  const frontendModules = path.join(ROOT, 'frontend', 'apps', 'enterprise-console', 'node_modules');
  const rootModules = path.join(ROOT, 'node_modules');
  let useStaticPreview = false;
  if (!skipInstall && !fs.existsSync(frontendModules) && !fs.existsSync(rootModules)) {
    try {
      run('dependency install', pm, packageManagerArgs(['install']), {
        timeoutMs: 180000,
        env: packageManagerEnv(),
      });
    } catch (error) {
      console.warn(`Dependency install did not complete: ${error.message}`);
      console.warn('Continuing with the no-dependency static platform preview.');
      useStaticPreview = true;
    }
  } else if (!fs.existsSync(frontendModules) && !fs.existsSync(rootModules)) {
    useStaticPreview = true;
  }

  if (!skipInfra) {
    if (hasCommand('docker', ['--version'])) {
      const composeArgs = ['compose', '-f', 'infra/docker/docker-compose.dev.yml'];
      if (withProxy) composeArgs.push('--profile', 'proxy');
      composeArgs.push('up', '-d');
      run('local infrastructure', 'docker', composeArgs);
    } else {
      console.warn('Docker was not found; continuing with frontend and local API gateway only.');
    }
  }

  spawnManaged('api-gateway', process.execPath, ['scripts/mock-api-gateway.js'], {
    env: { PORT: '8080', HOST: '0.0.0.0' },
  });
  await waitForHttp('http://localhost:8080/health', 30000);

  if (useStaticPreview) {
    spawnManaged('frontend-preview', process.execPath, ['scripts/static-platform-preview.js'], {
      env: { PORT: '3000', HOST: '0.0.0.0' },
    });
  } else {
    cleanFrontendRuntimeCache();
    spawnManaged('frontend', pm, packageManagerArgs(['--filter', 'enterprise-console', 'run', 'dev']), {
      env: {
        ...packageManagerEnv(),
        NEXT_PUBLIC_API_GATEWAY_URL: 'http://localhost:8080',
        NEXT_PUBLIC_WS_URL: 'ws://localhost:8080/ws',
        PORT: '3000',
        HOST: '0.0.0.0',
        HOSTNAME: '0.0.0.0',
      },
    });
  }

  await waitForHttp('http://localhost:3000', 120000);
  if (process.env.SKIP_STARTUP_VALIDATION === 'true') {
    console.log('Skipping startup validation due to SKIP_STARTUP_VALIDATION=true');
  } else {
    validateStartup();
  }
  openBrowser('http://localhost:3000');

  console.log('\nPlatform Ready\n');
  console.log('Frontend:');
  console.log('  http://localhost:3000');
  console.log('  http://platform.local');
  console.log('\nServices:');
  console.log('  Grafana:    http://localhost:3001');
  console.log('  Prometheus: http://localhost:9090');
  console.log('  MinIO:      http://localhost:9001');
  console.log('\nAPI Gateway:');
  console.log('  http://localhost:8080');
  console.log('\nLocal hostnames:');
  console.log('  powershell -ExecutionPolicy Bypass -File infra/local/hosts.ps1');
  console.log('  elevated: powershell -ExecutionPolicy Bypass -File infra/local/hosts.ps1 -Apply');
  console.log('\nPress Ctrl+C to stop frontend and local API gateway.');
  console.log(`Runtime logs: ${path.relative(ROOT, logDir)}`);
})().catch((error) => {
  console.error(error.message);
  shutdown();
  process.exit(1);
});
