const fs = require('fs');
const path = require('path');
const { ROOT, packageManagerName, run, runPackageManager } = require('./platform-utils');

const args = new Set(process.argv.slice(2));
const checkOnly = args.has('--check');
const pm = packageManagerName();

function printCheck(label, value) {
  console.log(`${label}: ${value}`);
}

console.log('Enterprise platform bootstrap');
printCheck('root', ROOT);
printCheck('package manager', pm);
run(process.execPath, ['--version']);

runPackageManager(['--version']);
runPackageManager(['config', 'get', 'registry']);
runPackageManager(['config', 'get', 'strict-ssl']);
runPackageManager(['config', 'get', 'cafile']);

if (!fs.existsSync(path.join(ROOT, 'package-lock.json')) && !fs.existsSync(path.join(ROOT, 'pnpm-lock.yaml'))) {
  console.warn('warning: no root lockfile found; installs are not reproducible yet');
}

if (checkOnly) {
  console.log('bootstrap check complete');
  process.exit(0);
}

const installArgs = pm === 'pnpm' ? ['install', '--frozen-lockfile'] : ['install'];
process.exit(runPackageManager(installArgs));
