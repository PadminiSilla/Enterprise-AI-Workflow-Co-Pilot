const fs = require('fs');
const path = require('path');
const {
  ROOT,
  toPosix,
  loadPackages,
  loadTsconfigs,
  internalDependencyGraph,
  topologicalOrder,
  writeJson,
} = require('./platform-utils');

const issues = [];

function issue(severity, area, message, file) {
  issues.push({ severity, area, message, file });
}

function exists(relPath) {
  return fs.existsSync(path.join(ROOT, relPath));
}

function walk(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'dist', 'build', 'coverage'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, predicate, results);
    else if (predicate(full, entry)) results.push(toPosix(path.relative(ROOT, full)));
  }
  return results.sort();
}

const packages = loadPackages().filter((pkg) => !pkg.relDir.includes('node_modules'));
const workspaces = packages.filter((pkg) => pkg.relDir !== '.');
const rootPackage = packages.find((pkg) => pkg.relDir === '.');
const tsconfigs = loadTsconfigs().filter((cfg) => !cfg.relDir.includes('node_modules'));
const tsconfigByDir = new Map(tsconfigs.map((cfg) => [cfg.relDir, cfg]));
const workspaceByName = new Map(workspaces.map((pkg) => [pkg.name, pkg]));
const graph = internalDependencyGraph(workspaces);
const { order, cycles } = topologicalOrder(graph);

if (!exists('pnpm-workspace.yaml')) issue('critical', 'package-manager', 'pnpm-workspace.yaml is missing');
if (!exists('pnpm-lock.yaml')) issue('critical', 'package-manager', 'pnpm-lock.yaml is missing');
if (!rootPackage?.json.packageManager?.startsWith('pnpm@')) {
  issue('critical', 'package-manager', 'root packageManager must pin pnpm', 'package.json');
}

for (const lockfile of walk(ROOT, (full, entry) => ['package-lock.json', 'yarn.lock'].includes(entry.name))) {
  issue('high', 'package-manager', `non-pnpm lockfile is present: ${lockfile}`, lockfile);
}

const versions = {};
for (const pkg of packages) {
  for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [dep, range] of Object.entries(pkg[field] || {})) {
      versions[dep] ||= {};
      versions[dep][range] ||= [];
      versions[dep][range].push(pkg.name);
      if (String(range).startsWith('workspace:') && !workspaceByName.has(dep)) {
        issue('critical', 'dependencies', `workspace dependency ${dep} is not a workspace package`, pkg.relFile);
      }
    }
  }
}

for (const [dep, ranges] of Object.entries(versions).sort(([a], [b]) => a.localeCompare(b))) {
  const uniqueRanges = Object.keys(ranges);
  if (uniqueRanges.length > 1) {
    issue('high', 'dependencies', `${dep} has version drift: ${uniqueRanges.join(', ')}`);
  }

  for (const range of uniqueRanges) {
    const managed =
      String(range).startsWith('catalog:') ||
      String(range).startsWith('workspace:') ||
      String(range).startsWith('file:') ||
      String(range).startsWith('link:') ||
      String(range).startsWith('portal:');
    if (!managed) {
      issue(
        'high',
        'dependencies',
        `${dep} uses unmanaged range ${range}; move shared dependency versions into pnpm-workspace.yaml catalog`,
      );
    }
  }
}

for (const cycle of cycles) {
  issue('critical', 'dependencies', `circular workspace dependency: ${cycle.join(' -> ')}`);
}

const rootRefs = new Set(
  (tsconfigByDir.get('.')?.references || []).map((ref) => toPosix(path.normalize(ref)).replace(/^\.\//, '')),
);

for (const pkg of workspaces) {
  const tsconfig = tsconfigByDir.get(pkg.relDir);
  if (!tsconfig) continue;

  if (!rootRefs.has(pkg.relDir)) {
    issue('high', 'typescript', 'workspace tsconfig is missing from root solution references', tsconfig.relFile);
  }

  if ((pkg.scripts.build || pkg.scripts['type-check'] || pkg.scripts.typecheck) && tsconfig.compilerOptions.composite !== true) {
    issue('high', 'typescript', 'buildable workspace must enable compilerOptions.composite', tsconfig.relFile);
  }

  const expectedRefs = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
    ...pkg.peerDependencies,
    ...pkg.optionalDependencies,
  })
    .filter((dep) => workspaceByName.has(dep) && tsconfigByDir.has(workspaceByName.get(dep).relDir))
    .map((dep) => toPosix(path.relative(pkg.dir, workspaceByName.get(dep).dir)))
    .sort();
  const actualRefs = [...tsconfig.references].sort();
  for (const ref of expectedRefs) {
    if (!actualRefs.includes(ref)) {
      issue('high', 'typescript', `missing composite reference to ${ref}`, tsconfig.relFile);
    }
  }
}

const workflows = walk(path.join(ROOT, '.github'), (full, entry) => /\.ya?ml$/i.test(entry.name));
for (const workflow of workflows) {
  const content = fs.readFileSync(path.join(ROOT, workflow), 'utf8');
  if (/\bnpm (install|ci|run|test|--workspace)\b|\bnpx\b/.test(content)) {
    issue('medium', 'ci', 'workflow still uses npm/npx instead of pnpm', workflow);
  }
  if (/cache:\s*['"]?npm['"]?/.test(content)) {
    issue('medium', 'ci', 'workflow still uses npm cache instead of pnpm cache', workflow);
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  packageManager: rootPackage?.json.packageManager || null,
  workspaceCount: workspaces.length,
  buildOrder: order,
  issues,
};

writeJson(path.join(ROOT, 'docs', 'reports', 'monorepo-verification.json'), report);

for (const item of issues) {
  console.log(`[${item.severity}] ${item.area}: ${item.message}${item.file ? ` (${item.file})` : ''}`);
}

console.log(`monorepo verification complete: ${issues.length} issue(s)`);
console.log('report: docs/reports/monorepo-verification.json');

if (issues.some((item) => ['critical', 'high'].includes(item.severity))) process.exit(1);
