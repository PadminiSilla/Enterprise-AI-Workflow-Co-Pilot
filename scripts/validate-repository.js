const fs = require('fs');
const path = require('path');
const {
  ROOT,
  toPosix,
  loadPackages,
  loadTsconfigs,
  workspacePackages,
  internalDependencyGraph,
  topologicalOrder,
  writeJson,
} = require('./platform-utils');

const packages = loadPackages();
const workspaces = workspacePackages();
const tsconfigs = loadTsconfigs();
const packageNames = new Map(workspaces.map((pkg) => [pkg.name, pkg]));
const graph = internalDependencyGraph(workspaces);
const { order, cycles } = topologicalOrder(graph);
const issues = [];

function issue(severity, area, message, file) {
  issues.push({ severity, area, message, file });
}

const rootPkg = packages.find((pkg) => pkg.relDir === '.');
if (!rootPkg) issue('critical', 'workspace', 'root package.json is missing');
if (!fs.existsSync(path.join(ROOT, 'package-lock.json')) && !fs.existsSync(path.join(ROOT, 'pnpm-lock.yaml'))) {
  issue('critical', 'dependencies', 'no root lockfile found; installs are non-deterministic');
}

for (const pkg of workspaces) {
  if (!pkg.private && !pkg.name.startsWith('@')) {
    issue('medium', 'workspace', 'service package is publishable; set private=true unless intentionally public', pkg.relFile);
  }
  for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const [dep, range] of Object.entries(pkg[field] || {})) {
      if (String(range).startsWith('workspace:') && !packageNames.has(dep)) {
        issue('critical', 'dependencies', `workspace dependency ${dep} is not declared as a workspace package`, pkg.relFile);
      }
    }
  }
}

const versions = {};
for (const pkg of packages) {
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [dep, range] of Object.entries(pkg[field] || {})) {
      versions[dep] ||= {};
      versions[dep][range] ||= [];
      versions[dep][range].push(pkg.name);
    }
  }
}

for (const dep of ['typescript', '@types/node', 'zod', 'ioredis', 'bullmq', '@prisma/client', 'prisma', 'pino']) {
  if (versions[dep] && Object.keys(versions[dep]).length > 1) {
    issue('high', 'dependencies', `${dep} has version drift: ${Object.keys(versions[dep]).join(', ')}`);
  }
}

if (cycles.length) {
  for (const cycle of cycles) issue('critical', 'dependencies', `circular dependency: ${cycle.join(' -> ')}`);
}

const tsconfigByDir = new Map(tsconfigs.map((cfg) => [cfg.relDir, cfg]));
const rootTsconfig = tsconfigs.find((cfg) => cfg.relFile === 'tsconfig.json');
const rootRefs = new Set((rootTsconfig?.references || []).map((ref) => toPosix(path.normalize(ref)).replace(/^\.\//, '')));

for (const pkg of workspaces) {
  const tsconfig = tsconfigByDir.get(pkg.relDir);
  if (!tsconfig) {
    issue('medium', 'typescript', 'workspace has no tsconfig.json', pkg.relFile);
    continue;
  }
  if (!rootRefs.has(pkg.relDir) && !pkg.relDir.startsWith('frontend/libs/')) {
    issue('high', 'typescript', 'workspace tsconfig is not referenced by root tsconfig.json', tsconfig.relFile);
  }
  if (pkg.scripts.build && tsconfig.compilerOptions.composite !== true) {
    issue('high', 'typescript', 'buildable workspace should set compilerOptions.composite=true for tsc -b', tsconfig.relFile);
  }
}

const openApiFiles = [];
const dockerFiles = [];
const helmCharts = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['.git', 'node_modules', 'dist', 'build'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    const rel = toPosix(path.relative(ROOT, full));
    if (entry.isDirectory()) walk(full);
    else if (/openapi|swagger/i.test(entry.name) && /\.(json|ya?ml)$/i.test(entry.name)) openApiFiles.push(rel);
    else if (entry.name === 'Dockerfile' || /^docker-compose.*\.ya?ml$/i.test(entry.name)) dockerFiles.push(rel);
    else if (entry.name === 'Chart.yaml') helmCharts.push(rel);
  }
}
walk(ROOT);

const report = {
  generatedAt: new Date().toISOString(),
  packageManager: fs.existsSync(path.join(ROOT, 'pnpm-lock.yaml')) ? 'pnpm' : 'npm',
  workspaceCount: workspaces.length,
  workspaces: workspaces.map((pkg) => ({
    name: pkg.name,
    path: pkg.relDir,
    scripts: Object.keys(pkg.scripts).sort(),
  })),
  dependencyGraph: graph,
  buildOrder: order,
  duplicateDependencyVersions: Object.fromEntries(
    Object.entries(versions)
      .filter(([, ranges]) => Object.keys(ranges).length > 1)
      .sort(([a], [b]) => a.localeCompare(b)),
  ),
  tsconfigs: tsconfigs.map((cfg) => ({
    path: cfg.relFile,
    extends: cfg.extends || null,
    composite: cfg.compilerOptions.composite === true,
    references: cfg.references,
  })),
  validationSurfaces: {
    openApiFiles,
    dockerFiles,
    helmCharts,
  },
  issues,
};

writeJson(path.join(ROOT, 'docs', 'reports', 'repository-validation.json'), report);

for (const item of issues) {
  console.log(`[${item.severity}] ${item.area}: ${item.message}${item.file ? ` (${item.file})` : ''}`);
}

console.log(`repository validation complete: ${issues.length} issue(s)`);
console.log('report: docs/reports/repository-validation.json');

if (issues.some((item) => item.severity === 'critical')) process.exit(1);
