const {
  workspacePackages,
  packageManagerName,
  runPackageManager,
  internalDependencyGraph,
  topologicalOrder,
} = require('./platform-utils');

const scriptArg = process.argv[2];
const scripts = scriptArg ? scriptArg.split(',').map((item) => item.trim()).filter(Boolean) : [];
const mode = process.argv.includes('--continue') ? 'continue' : 'fail-fast';

if (!scripts.length) {
  console.error('usage: node scripts/run-workspaces.js <script[,script...]> [--continue]');
  process.exit(2);
}

const packages = workspacePackages();
const byName = new Map(packages.map((pkg) => [pkg.name, pkg]));
const graph = internalDependencyGraph(packages);
const { order, cycles } = topologicalOrder(graph);
const pm = packageManagerName();
let failed = 0;

if (cycles.length) {
  console.error(`circular workspace dependencies detected: ${JSON.stringify(cycles)}`);
  process.exit(1);
}

for (const name of order) {
  const pkg = byName.get(name);
  if (!pkg) continue;
  for (const script of scripts) {
    if (!pkg.scripts[script]) continue;
    console.log(`\n==> ${name}: ${script}`);
    const args = pm === 'pnpm'
      ? ['--filter', name, 'run', script]
      : ['--workspace', name, 'run', script];
    const status = runPackageManager(args);
    if (status !== 0) {
      failed += 1;
      if (mode !== 'continue') process.exit(status);
    }
  }
}

if (failed) {
  console.error(`${failed} workspace script(s) failed`);
  process.exit(1);
}

console.log(`workspace ${scripts.join(',')} complete`);
