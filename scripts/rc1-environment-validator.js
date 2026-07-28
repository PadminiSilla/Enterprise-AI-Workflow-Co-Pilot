const fs = require('fs');
const https = require('https');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, readJson, writeJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const JSON_REPORT = path.join(REPORT_DIR, 'rc1-environment-remediation.json');
const MD_REPORT = path.join(ROOT, 'docs', 'RC1_ENVIRONMENT_REMEDIATION_PLAN.md');
const args = new Set(process.argv.slice(2));
const strict = args.has('--strict');

const WINDOWS_INSTALLS = {
  node: ['winget install OpenJS.NodeJS.LTS'],
  pnpm: ['corepack enable', 'corepack prepare pnpm@11.5.0 --activate'],
  docker: ['winget install Docker.DockerDesktop'],
  compose: ['Docker Compose ships with Docker Desktop. Restart PowerShell after Docker Desktop starts.'],
  helm: ['winget install Helm.Helm'],
  kubectl: ['winget install Kubernetes.kubectl'],
  git: ['winget install Git.Git'],
  openssl: ['winget install FireDaemon.OpenSSL'],
  certificates: [
    '$env:NODE_OPTIONS="--use-system-ca"',
    'Import enterprise root CA into Windows Trusted Root Certification Authorities',
    'corepack pnpm config set strict-ssl true',
  ],
};

const MAC_INSTALLS = {
  node: ['brew install node@20'],
  pnpm: ['corepack enable', 'corepack prepare pnpm@11.5.0 --activate'],
  docker: ['brew install --cask docker'],
  compose: ['Docker Compose ships with Docker Desktop.'],
  helm: ['brew install helm'],
  kubectl: ['brew install kubectl'],
  git: ['brew install git'],
  openssl: ['brew install openssl'],
  certificates: ['export NODE_OPTIONS=--use-system-ca', 'Install enterprise CA into the system keychain'],
};

const LINUX_INSTALLS = {
  node: ['Install Node 20 LTS from NodeSource, asdf, nvm, or your distro package manager'],
  pnpm: ['corepack enable', 'corepack prepare pnpm@11.5.0 --activate'],
  docker: ['Install Docker Engine and Docker Compose plugin from Docker packages'],
  compose: ['Install docker compose plugin'],
  helm: ['Install Helm from https://helm.sh/docs/intro/install/'],
  kubectl: ['Install kubectl from Kubernetes packages'],
  git: ['Install git from your distro package manager'],
  openssl: ['Install openssl and ca-certificates from your distro package manager'],
  certificates: ['Install enterprise root CA into OS trust store', 'export NODE_OPTIONS=--use-system-ca'],
};

function installCommands(key) {
  if (process.platform === 'win32') return WINDOWS_INSTALLS[key] || [];
  if (process.platform === 'darwin') return MAC_INSTALLS[key] || [];
  return LINUX_INSTALLS[key] || [];
}

function run(command, commandArgs = [], options = {}) {
  const startedAt = Date.now();
  const useCmdShim = process.platform === 'win32' && /\.cmd$/i.test(command);
  const result = spawnSync(useCmdShim ? 'cmd.exe' : command, useCmdShim ? ['/d', '/s', '/c', command, ...commandArgs] : commandArgs, {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: options.timeout || 30000,
    env: { ...process.env, ...options.env },
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  if (result.error) {
    return {
      ok: false,
      status: result.error.code === 'ETIMEDOUT' ? 'timeout' : 'missing',
      durationMs: Date.now() - startedAt,
      error: result.error.message,
      output,
    };
  }
  return {
    ok: result.status === 0,
    status: result.status === 0 ? 'passed' : 'failed',
    exitCode: result.status,
    durationMs: Date.now() - startedAt,
    output,
  };
}

function major(versionText) {
  const match = /v?(\d+)\./.exec(versionText || '');
  return match ? Number(match[1]) : null;
}

function nodeRange() {
  return (readJson(path.join(ROOT, 'package.json')).engines || {}).node || '>=20.12.0 <23';
}

function nodeOk(versionText) {
  const current = major(versionText);
  return current === 20 || current === 22;
}

function checkCommand(id, label, command, commandArgs, options = {}) {
  const result = run(command, commandArgs, options);
  const ok = options.validate ? options.validate(result.output) : result.ok;
  return {
    id,
    label,
    command: [command, ...commandArgs].join(' '),
    ok,
    status: ok ? 'passed' : result.ok ? 'failed' : result.status,
    output: result.output,
    error: result.error,
    remediation: options.remediation,
    installCommands: installCommands(options.installKey || id),
  };
}

function tlsCheck() {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const request = https.request('https://registry.npmjs.org/-/ping', { method: 'GET', timeout: 15000 }, (response) => {
      response.resume();
      const ok = response.statusCode >= 200 && response.statusCode < 400;
      resolve({
        id: 'certificates',
        label: 'TLS certificate trust',
        command: 'GET https://registry.npmjs.org/-/ping',
        ok,
        status: ok ? 'passed' : 'failed',
        durationMs: Date.now() - startedAt,
        output: `HTTP ${response.statusCode}`,
        remediation: 'Trust the enterprise root CA at the OS level and run Node with --use-system-ca on Windows.',
        installCommands: installCommands('certificates'),
      });
    });
    request.on('timeout', () => request.destroy(new Error('TLS registry check timed out')));
    request.on('error', (error) => {
      resolve({
        id: 'certificates',
        label: 'TLS certificate trust',
        command: 'GET https://registry.npmjs.org/-/ping',
        ok: false,
        status: 'failed',
        durationMs: Date.now() - startedAt,
        error: error.message,
        remediation: 'Trust the enterprise root CA at the OS level and run Node with --use-system-ca on Windows.',
        installCommands: installCommands('certificates'),
      });
    });
    request.end();
  });
}

function rows(checks) {
  return checks
    .map((check) => {
      const commands = check.installCommands.length ? check.installCommands.map((cmd) => `<br>${cmd}`).join('') : '';
      const evidence = check.error || check.output || '';
      return `| ${check.label} | ${check.status} | ${String(evidence).replace(/\r?\n/g, '<br>').slice(0, 220)} | ${check.remediation || ''}${commands} |`;
    })
    .join('\n');
}

async function main() {
  const corepack = process.platform === 'win32' ? 'corepack.cmd' : 'corepack';
  const docker = process.platform === 'win32' ? 'docker.exe' : 'docker';
  const helm = process.platform === 'win32' ? 'helm.exe' : 'helm';
  const kubectl = process.platform === 'win32' ? 'kubectl.exe' : 'kubectl';
  const git = process.platform === 'win32' ? 'git.exe' : 'git';
  const openssl = process.platform === 'win32' ? 'openssl.exe' : 'openssl';

  const checks = [
    checkCommand('node', 'Node.js version', process.execPath, ['--version'], {
      validate: nodeOk,
      remediation: `Install Node 20 LTS or 22 LTS. Repo requires ${nodeRange()}.`,
    }),
    checkCommand('pnpm', 'pnpm version', corepack, ['pnpm', '--version'], {
      remediation: 'Enable Corepack and activate pnpm 11.5.0.',
    }),
    checkCommand('docker', 'Docker engine', docker, ['--version'], {
      remediation: 'Install Docker Desktop and start it before RC-1 validation.',
    }),
    checkCommand('compose', 'Docker Compose', docker, ['compose', 'version'], {
      installKey: 'compose',
      remediation: 'Use Docker Desktop or Docker Engine with the compose plugin.',
    }),
    checkCommand('helm', 'Helm', helm, ['version', '--short'], {
      remediation: 'Install Helm and ensure helm is on PATH.',
    }),
    checkCommand('kubectl', 'kubectl', kubectl, ['version', '--client'], {
      remediation: 'Install kubectl and configure access to the preview cluster.',
    }),
    checkCommand('git', 'Git', git, ['--version'], {
      remediation: 'Install Git and ensure git is on PATH.',
    }),
    checkCommand('openssl', 'OpenSSL', openssl, ['version'], {
      remediation: 'Install OpenSSL and OS CA certificates.',
    }),
    await tlsCheck(),
  ];

  const passed = checks.filter((check) => check.ok).length;
  const score = Math.round((passed / checks.length) * 100);
  const missing = checks.filter((check) => !check.ok);
  const report = {
    generatedAt: new Date().toISOString(),
    platform: process.platform,
    targetScore: 80,
    score,
    status: score >= 80 && missing.length === 0 ? 'passed' : 'failed',
    checks,
    missing: missing.map((check) => ({
      id: check.id,
      label: check.label,
      status: check.status,
      remediation: check.remediation,
      installCommands: check.installCommands,
    })),
    rerunCommands: [
      'corepack pnpm run rc1:env',
      'corepack pnpm install --frozen-lockfile',
      'corepack pnpm run rc1:validate',
      'corepack pnpm run rc1:report',
    ],
  };

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  writeJson(JSON_REPORT, report);

  const markdown = `# RC-1 Environment Remediation Plan

Generated: ${report.generatedAt}

## Target

Achieve RC-1 score >= 80 on a clean machine by removing environment blockers before running the full RC-1 validation suite.

## Current Environment Score

${score}/100

## Prerequisite Matrix

| Check | Status | Evidence | Remediation |
| --- | --- | --- | --- |
${rows(checks)}

## Rerun Workflow

\`\`\`powershell
corepack pnpm run rc1:env
corepack pnpm install --frozen-lockfile
corepack pnpm run rc1:validate
corepack pnpm run rc1:report
\`\`\`

## Pass Criteria

- Node.js is 20.x or 22.x.
- pnpm resolves to 11.5.0 through Corepack.
- Docker, Docker Compose, Helm, kubectl, Git, and OpenSSL are available on PATH.
- TLS validation succeeds without disabling strict SSL.
- Full RC-1 validation reaches at least 80/100, with no required environment failures.
`;

  fs.writeFileSync(MD_REPORT, markdown);
  console.log(`RC-1 environment readiness: ${score}/100`);
  console.log(`json: ${path.relative(ROOT, JSON_REPORT)}`);
  console.log(`plan: ${path.relative(ROOT, MD_REPORT)}`);

  if (strict && report.status !== 'passed') process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
