const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, writeJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const RESULT_FILE = path.join(REPORT_DIR, 'deployment-verification-suite.json');
const args = new Set(process.argv.slice(2));
const startStack = args.has('--start-stack');
const preview = args.has('--preview');

function run(command, commandArgs, options = {}) {
  const startedAt = Date.now();
  const result = spawnSync(command, commandArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: options.timeout || 300000,
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  if (result.error) {
    return {
      ok: false,
      status: result.error.code === 'ETIMEDOUT' ? 'timeout' : 'failed',
      durationMs: Date.now() - startedAt,
      error: result.error.message,
      outputTail: output.slice(-3000),
    };
  }
  return {
    ok: result.status === 0,
    status: result.status === 0 ? 'passed' : 'failed',
    exitCode: result.status,
    durationMs: Date.now() - startedAt,
    outputTail: output.slice(-3000),
  };
}

function exists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function check(id, name, command, commandArgs, options = {}) {
  return {
    id,
    name,
    command: [command, ...commandArgs].join(' '),
    required: options.required !== false,
    run: () => run(command, commandArgs, options),
  };
}

const docker = process.platform === 'win32' ? 'docker.exe' : 'docker';
const helm = process.platform === 'win32' ? 'helm.exe' : 'helm';
const kubectl = process.platform === 'win32' ? 'kubectl.exe' : 'kubectl';

const checks = [
  check('docker-version', 'Docker available', docker, ['--version']),
  check('docker-compose-version', 'Docker compose available', docker, ['compose', 'version']),
  check('helm-version', 'Helm available', helm, ['version', '--short']),
  check('kubectl-context', 'Kubernetes context available', kubectl, ['config', 'current-context']),
];

const composeFiles = [
  'infra/docker/docker-compose.yml',
  'infra/docker/docker-compose.frontend.yml',
  'infra/docker/docker-compose.e2e.yml',
].filter(exists);

for (const file of composeFiles) {
  checks.push(check(`compose-config:${file}`, `Compose config: ${file}`, docker, ['compose', '-f', file, 'config', '--quiet']));
}

const helmCharts = [
  'infra/helm/enterprise-copilot',
  'infra/helm/observability',
].filter((chart) => exists(path.join(chart, 'Chart.yaml')));

for (const chart of helmCharts) {
  checks.push(check(`helm-dependency-build:${chart}`, `Helm dependency build: ${chart}`, helm, ['dependency', 'build', chart]));
  checks.push(check(`helm-lint:${chart}`, `Helm lint: ${chart}`, helm, ['lint', chart]));
  checks.push(check(`helm-template:${chart}`, `Helm template: ${chart}`, helm, ['template', 'rc1-validation', chart]));
}

if (startStack && exists('infra/docker/docker-compose.yml')) {
  checks.push(
    check('docker-stack-up', 'Docker stack starts', docker, ['compose', '-f', 'infra/docker/docker-compose.yml', 'up', '-d'], {
      timeout: 900000,
    }),
  );
  checks.push(check('docker-stack-ps', 'Docker stack status', docker, ['compose', '-f', 'infra/docker/docker-compose.yml', 'ps']));
}

if (preview) {
  checks.push(check('kubectl-namespace', 'Preview namespace access', kubectl, ['get', 'namespace', 'enterprise-copilot-preview']));
  for (const chart of helmCharts) {
    checks.push(
      check(
        `helm-preview-dry-run:${chart}`,
        `Preview Helm dry run: ${chart}`,
        helm,
        ['upgrade', '--install', 'rc1-preview', chart, '--namespace', 'enterprise-copilot-preview', '--dry-run'],
        { timeout: 600000 },
      ),
    );
  }
}

const results = [];
for (const validation of checks) {
  console.log(`\n==> ${validation.name}`);
  const result = validation.run();
  const item = {
    id: validation.id,
    name: validation.name,
    command: validation.command,
    required: validation.required,
    ...result,
  };
  results.push(item);
  console.log(`${item.status}: ${validation.command}`);
}

const failed = results.filter((item) => !item.ok && item.required);
const report = {
  generatedAt: new Date().toISOString(),
  mode: { startStack, preview },
  status: failed.length ? 'failed' : 'passed',
  checks: results,
};

fs.mkdirSync(REPORT_DIR, { recursive: true });
writeJson(RESULT_FILE, report);
console.log(`\ndeployment verification ${report.status}`);
console.log(`report: ${path.relative(ROOT, RESULT_FILE)}`);

if (failed.length) process.exit(1);
