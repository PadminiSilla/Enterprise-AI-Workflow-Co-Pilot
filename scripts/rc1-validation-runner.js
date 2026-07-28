const fs = require('fs');
const https = require('https');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, readJson, writeJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const RESULT_FILE = path.join(REPORT_DIR, 'rc1-validation-results.json');
const args = new Set(process.argv.slice(2));
const ci = args.has('--ci');
const skipInstall = args.has('--skip-install');
const skipTypecheck = args.has('--skip-typecheck');
const skipBuild = args.has('--skip-build');
const skipTests = args.has('--skip-tests');
const skipPlatform = args.has('--skip-platform');
const skipE2e = args.has('--skip-e2e');
const skipPreview = args.has('--skip-preview');
const failFast = args.has('--fail-fast');

function now() {
  return new Date().toISOString();
}

function commandLine(command, commandArgs) {
  return [command, ...commandArgs].join(' ');
}

function run(command, commandArgs = [], options = {}) {
  const startedAt = Date.now();
  const useCmdShim = process.platform === 'win32' && /\.cmd$/i.test(command);
  const result = spawnSync(useCmdShim ? 'cmd.exe' : command, useCmdShim ? ['/d', '/s', '/c', command, ...commandArgs] : commandArgs, {
    cwd: options.cwd || ROOT,
    encoding: 'utf8',
    timeout: options.timeout || 300000,
    env: { ...process.env, ...options.env },
  });
  const durationMs = Date.now() - startedAt;
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();

  if (result.error) {
    return {
      ok: false,
      status: result.error.code === 'ETIMEDOUT' ? 'timeout' : 'failed',
      exitCode: null,
      durationMs,
      output,
      error: result.error.message,
    };
  }

  return {
    ok: result.status === 0,
    status: result.status === 0 ? 'passed' : 'failed',
    exitCode: result.status,
    durationMs,
    output,
  };
}

function detectPnpmCommand() {
  return process.platform === 'win32' ? 'corepack.cmd' : 'corepack';
}

function pnpmArgs(commandArgs) {
  return ['pnpm', ...commandArgs];
}

function parseNodeRange(range) {
  const min = />=\s*(\d+)\.(\d+)\.(\d+)/.exec(range || '');
  const max = /<\s*(\d+)/.exec(range || '');
  return {
    min: min ? min.slice(1).map(Number) : null,
    maxMajor: max ? Number(max[1]) : null,
  };
}

function nodeSatisfies(range) {
  const current = process.versions.node.split('.').map(Number);
  const parsed = parseNodeRange(range);
  if (parsed.min) {
    for (let index = 0; index < 3; index += 1) {
      if (current[index] > parsed.min[index]) break;
      if (current[index] < parsed.min[index]) return false;
    }
  }
  if (parsed.maxMajor && current[0] >= parsed.maxMajor) return false;
  return true;
}

function checkCommand(name, command, commandArgs = ['--version']) {
  const result = run(command, commandArgs, { timeout: 30000 });
  return {
    name,
    command: commandLine(command, commandArgs),
    ok: result.ok,
    status: result.status,
    durationMs: result.durationMs,
    output: result.output,
    error: result.error,
  };
}

function checkTls() {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const request = https.request(
      'https://registry.npmjs.org/-/ping',
      { method: 'GET', timeout: 15000 },
      (response) => {
        response.resume();
        resolve({
          name: 'TLS registry trust',
          command: 'GET https://registry.npmjs.org/-/ping',
          ok: response.statusCode >= 200 && response.statusCode < 400,
          status: response.statusCode >= 200 && response.statusCode < 400 ? 'passed' : 'failed',
          durationMs: Date.now() - startedAt,
          output: `HTTP ${response.statusCode}`,
        });
      },
    );
    request.on('timeout', () => {
      request.destroy(new Error('TLS registry check timed out'));
    });
    request.on('error', (error) => {
      resolve({
        name: 'TLS registry trust',
        command: 'GET https://registry.npmjs.org/-/ping',
        ok: false,
        status: 'failed',
        durationMs: Date.now() - startedAt,
        error: error.message,
      });
    });
    request.end();
  });
}

async function environmentChecks() {
  const rootPackage = readJson(path.join(ROOT, 'package.json'));
  const nodeRange = rootPackage.engines && rootPackage.engines.node;
  const checks = [
    {
      name: 'Node version',
      command: 'node --version',
      ok: nodeSatisfies(nodeRange),
      status: nodeSatisfies(nodeRange) ? 'passed' : 'failed',
      durationMs: 0,
      output: `v${process.versions.node}; expected ${nodeRange}`,
    },
    checkCommand('pnpm version', detectPnpmCommand(), pnpmArgs(['--version'])),
    checkCommand('Docker', process.platform === 'win32' ? 'docker.exe' : 'docker', ['--version']),
    checkCommand('Docker compose', process.platform === 'win32' ? 'docker.exe' : 'docker', ['compose', 'version']),
    checkCommand('Helm', process.platform === 'win32' ? 'helm.exe' : 'helm', ['version', '--short']),
    checkCommand('Kubernetes context', process.platform === 'win32' ? 'kubectl.exe' : 'kubectl', ['config', 'current-context']),
  ];
  checks.push(await checkTls());
  return checks;
}

function step(id, name, command, commandArgs, options = {}) {
  return {
    id,
    name,
    command: commandLine(command, commandArgs),
    weight: options.weight || 1,
    required: options.required !== false,
    skipped: options.skipped || false,
    skipReason: options.skipReason,
    run: () => run(command, commandArgs, { timeout: options.timeout || 300000, env: options.env }),
  };
}

function skippedStep(id, name, weight, reason) {
  return {
    id,
    name,
    command: 'not executed',
    weight,
    required: true,
    skipped: true,
    skipReason: reason,
    run: () => ({
      ok: false,
      status: 'skipped',
      exitCode: null,
      durationMs: 0,
      output: '',
      error: reason,
    }),
  };
}

function buildSteps() {
  const corepack = detectPnpmCommand();
  const steps = [
    step('workspace-validation', 'Workspace validation', 'node', ['scripts/verify-monorepo.js'], { weight: 12 }),
    step('repository-validation', 'Repository validation', 'node', ['scripts/validate-repository.js'], { weight: 8 }),
  ];

  steps.unshift(
    skipInstall
      ? skippedStep('install', 'Frozen pnpm install', 15, 'Skipped by --skip-install')
      : step('install', 'Frozen pnpm install', corepack, pnpmArgs(['install', '--frozen-lockfile']), {
          weight: 15,
          timeout: 900000,
          env: process.platform === 'win32' ? { NODE_OPTIONS: process.env.NODE_OPTIONS || '--use-system-ca' } : {},
        }),
  );

  steps.push(
    skipTypecheck
      ? skippedStep('typecheck', 'TypeScript validation', 13, 'Skipped by --skip-typecheck')
      : step('typecheck', 'TypeScript validation', corepack, pnpmArgs(['run', 'typecheck']), { weight: 13, timeout: 600000 }),
    skipBuild
      ? skippedStep('build', 'Workspace build validation', 13, 'Skipped by --skip-build')
      : step('build', 'Workspace build validation', corepack, pnpmArgs(['run', 'build:workspaces']), {
          weight: 13,
          timeout: 900000,
        }),
    skipTests
      ? skippedStep('tests', 'Workspace test validation', 12, 'Skipped by --skip-tests')
      : step('tests', 'Workspace test validation', corepack, pnpmArgs(['run', 'test:workspaces']), {
          weight: 12,
          timeout: 900000,
        }),
    step('deployment-suite', 'Deployment verification suite', 'node', ['scripts/deployment-verification-suite.js'], {
      weight: 10,
      timeout: 600000,
    }),
  );

  steps.push(
    skipPlatform
      ? skippedStep('docker-stack', 'Docker stack start validation', 7, 'Skipped by --skip-platform')
      : step('docker-stack', 'Docker stack start validation', 'node', ['scripts/deployment-verification-suite.js', '--start-stack'], {
          weight: 7,
          timeout: 900000,
        }),
    skipPlatform
      ? skippedStep('golden-path', 'Golden Path validation', 5, 'Skipped by --skip-platform')
      : step('golden-path', 'Golden Path validation', 'node', ['scripts/verify-golden-path.js'], {
          weight: 5,
          timeout: 180000,
        }),
  );

  steps.push(
    skipE2e
      ? skippedStep('e2e', 'E2E suite', 4, 'Skipped by --skip-e2e')
      : step('e2e', 'E2E suite', corepack, pnpmArgs(['run', 'test:e2e:platform']), { weight: 4, timeout: 900000 }),
  );

  steps.push(
    skipPreview
      ? skippedStep('preview-deploy', 'Preview deployment validation', 1, 'Skipped by --skip-preview')
      : step('preview-deploy', 'Preview deployment validation', 'node', ['scripts/deployment-verification-suite.js', '--preview'], {
          weight: 1,
          timeout: 600000,
        }),
  );

  return steps;
}

function score(items) {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  const passed = items.filter((item) => item.ok).reduce((sum, item) => sum + item.weight, 0);
  return total === 0 ? 0 : Math.round((passed / total) * 100);
}

async function main() {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const startedAt = now();
  const envChecks = await environmentChecks();
  const steps = buildSteps();
  const validations = [];

  for (const validation of steps) {
    console.log(`\n==> ${validation.name}`);
    const result = validation.run();
    const item = {
      id: validation.id,
      name: validation.name,
      command: validation.command,
      weight: validation.weight,
      required: validation.required,
      ok: result.ok,
      status: result.status,
      exitCode: result.exitCode,
      durationMs: result.durationMs,
      outputTail: result.output ? result.output.slice(-4000) : '',
      error: result.error,
    };
    validations.push(item);
    console.log(`${item.status}: ${validation.command}`);
    if (!item.ok && failFast) break;
  }

  const allItems = [
    ...envChecks.map((item) => ({ ...item, id: `env:${item.name}`, weight: item.name === 'TLS registry trust' ? 5 : 4 })),
    ...validations,
  ];
  const requiredFailures = allItems.filter((item) => !item.ok && item.required !== false);
  const report = {
    releaseCandidate: 'RC-1',
    generatedAt: now(),
    startedAt,
    completedAt: now(),
    mode: {
      ci,
      skipInstall,
      skipTypecheck,
      skipBuild,
      skipTests,
      skipPlatform,
      skipE2e,
      skipPreview,
      failFast,
    },
    environment: {
      platform: process.platform,
      arch: process.arch,
      node: process.version,
      cwd: ROOT,
    },
    checks: {
      environment: envChecks,
      validations,
    },
    score: score(allItems),
    status: requiredFailures.length ? 'failed' : 'passed',
    requiredFailures: requiredFailures.map((item) => ({ id: item.id, name: item.name, status: item.status, error: item.error })),
  };

  writeJson(RESULT_FILE, report);
  console.log(`\nRC-1 validation ${report.status}: ${report.score}/100`);
  console.log(`report: ${path.relative(ROOT, RESULT_FILE)}`);

  if (report.status !== 'passed') process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
