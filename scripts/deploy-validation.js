const fs = require('fs');
const path = require('path');
const { ROOT, run } = require('./platform-utils');

const checks = [
  ['repository validation', process.execPath, ['scripts/validate-repository.js']],
  ['bootstrap preflight', process.execPath, ['scripts/bootstrap.js', '--check']],
];

const helmCharts = [
  'infra/helm/enterprise-copilot',
  'infra/helm/observability',
].filter((chart) => fs.existsSync(path.join(ROOT, chart, 'Chart.yaml')));

for (const chart of helmCharts) {
  checks.push([`helm lint ${chart}`, 'helm', ['lint', chart]]);
}

const composeFiles = [
  'infra/docker/docker-compose.yml',
  'infra/docker/docker-compose.frontend.yml',
  'infra/docker/docker-compose.e2e.yml',
].filter((file) => fs.existsSync(path.join(ROOT, file)));

for (const file of composeFiles) {
  checks.push([`docker compose config ${file}`, 'docker', ['compose', '-f', file, 'config', '--quiet']]);
}

let failed = 0;
for (const [name, command, args] of checks) {
  console.log(`\n==> ${name}`);
  let status = 0;
  try {
    status = run(command, args);
  } catch (error) {
    if (error && error.code === 'ENOENT') {
      console.error(`missing required command: ${command}`);
      status = 1;
    } else {
      throw error;
    }
  }
  if (status !== 0) failed += 1;
}

if (failed) {
  console.error(`${failed} deploy validation check(s) failed`);
  process.exit(1);
}

console.log('deploy validation complete');
