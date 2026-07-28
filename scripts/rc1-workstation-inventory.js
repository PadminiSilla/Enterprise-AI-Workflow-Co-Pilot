const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const { spawnSync } = require('child_process');
const { ROOT, writeJson } = require('./platform-utils');

const REPORT_DIR = path.join(ROOT, 'docs', 'reports');
const JSON_REPORT = path.join(REPORT_DIR, 'rc1-workstation-inventory.json');
const MD_REPORT = path.join(ROOT, 'docs', 'RC1_WORKSTATION_INVENTORY.md');

const COMMANDS = [
  ['node', ['--version']],
  ['npm', ['--version']],
  ['corepack', ['--version']],
  ['pnpm', ['--version']],
  ['docker', ['--version']],
  ['docker', ['compose', 'version']],
  ['helm', ['version', '--short']],
  ['kubectl', ['version', '--client']],
  ['git', ['--version']],
  ['openssl', ['version']],
  ['winget', ['--version']],
];

function run(command, args = []) {
  const exe = process.platform === 'win32' && !/\.(exe|cmd|ps1)$/i.test(command) ? `${command}.exe` : command;
  const result = spawnSync(exe, args, {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 30000,
  });
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  return {
    command: [command, ...args].join(' '),
    ok: result.status === 0,
    status: result.error ? 'missing' : result.status === 0 ? 'passed' : 'failed',
    exitCode: result.status,
    error: result.error ? result.error.message : undefined,
    output,
  };
}

function splitPath(value) {
  return String(value || '')
    .split(path.delimiter)
    .map((item) => item.trim())
    .filter(Boolean);
}

function pathRows(entries) {
  return entries.map((entry) => `| ${entry.scope} | ${entry.value} | ${entry.exists ? 'yes' : 'no'} |`).join('\n');
}

function tlsCheck() {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const request = https.request('https://registry.npmjs.org/-/ping', { timeout: 15000 }, (response) => {
      response.resume();
      resolve({
        ok: response.statusCode >= 200 && response.statusCode < 400,
        status: response.statusCode >= 200 && response.statusCode < 400 ? 'passed' : 'failed',
        output: `HTTP ${response.statusCode}`,
        durationMs: Date.now() - startedAt,
      });
    });
    request.on('timeout', () => request.destroy(new Error('TLS registry check timed out')));
    request.on('error', (error) => {
      resolve({
        ok: false,
        status: 'failed',
        error: error.message,
        durationMs: Date.now() - startedAt,
      });
    });
    request.end();
  });
}

async function main() {
  const userPath = process.env.Path || process.env.PATH || '';
  const pathEntries = splitPath(userPath).map((value) => ({
    scope: 'process',
    value,
    exists: fs.existsSync(value),
  }));
  const checks = COMMANDS.map(([command, args]) => run(command, args));
  const tls = await tlsCheck();
  const nodeOptions = process.env.NODE_OPTIONS || '';

  const report = {
    generatedAt: new Date().toISOString(),
    host: os.hostname(),
    platform: process.platform,
    release: os.release(),
    arch: os.arch(),
    nodeOptions,
    pathEntries,
    checks,
    tls,
    missingTools: checks.filter((check) => !check.ok).map((check) => check.command),
    pathIssues: pathEntries.filter((entry) => !entry.exists),
  };

  fs.mkdirSync(REPORT_DIR, { recursive: true });
  writeJson(JSON_REPORT, report);

  const md = `# RC-1 Workstation Inventory

Generated: ${report.generatedAt}

## Host

- Host: ${report.host}
- Platform: ${report.platform} ${report.release}
- Architecture: ${report.arch}
- NODE_OPTIONS: ${nodeOptions || '(not set)'}

## Tool Inventory

| Tool | Status | Evidence |
| --- | --- | --- |
${checks.map((check) => `| ${check.command} | ${check.status} | ${String(check.error || check.output || '').replace(/\r?\n/g, '<br>').slice(0, 240)} |`).join('\n')}
| TLS registry trust | ${tls.status} | ${tls.error || tls.output || ''} |

## PATH Audit

| Scope | Entry | Exists |
| --- | --- | --- |
${pathRows(pathEntries)}

## Missing Tools

${report.missingTools.length ? report.missingTools.map((item) => `- ${item}`).join('\n') : '- None'}

## PATH Issues

${report.pathIssues.length ? report.pathIssues.map((item) => `- ${item.value}`).join('\n') : '- None'}
`;

  fs.writeFileSync(MD_REPORT, md);
  console.log(`inventory: ${path.relative(ROOT, MD_REPORT)}`);
  console.log(`json: ${path.relative(ROOT, JSON_REPORT)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
