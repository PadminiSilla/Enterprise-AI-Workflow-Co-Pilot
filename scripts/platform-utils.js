const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage', '.turbo', '.nx']);

function toPosix(value) {
  return value.replace(/\\/g, '/');
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function walk(dir, predicate, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, predicate, results);
    } else if (predicate(full, entry)) {
      results.push(full);
    }
  }
  return results;
}

function findFiles(fileName) {
  return walk(ROOT, (full, entry) => entry.isFile() && entry.name === fileName)
    .sort((a, b) => toPosix(path.relative(ROOT, a)).localeCompare(toPosix(path.relative(ROOT, b))));
}

function findPackageFiles() {
  return findFiles('package.json');
}

function findTsconfigFiles() {
  return walk(ROOT, (full, entry) => entry.isFile() && /^tsconfig.*\.json$/.test(entry.name))
    .sort((a, b) => toPosix(path.relative(ROOT, a)).localeCompare(toPosix(path.relative(ROOT, b))));
}

function loadPackages() {
  return findPackageFiles().map((file) => {
    const json = readJson(file);
    const dir = path.dirname(file);
    const relDir = toPosix(path.relative(ROOT, dir)) || '.';
    return {
      name: json.name || relDir,
      version: json.version,
      private: json.private === true,
      file,
      relFile: toPosix(path.relative(ROOT, file)),
      dir,
      relDir,
      json,
      dependencies: json.dependencies || {},
      devDependencies: json.devDependencies || {},
      peerDependencies: json.peerDependencies || {},
      optionalDependencies: json.optionalDependencies || {},
      scripts: json.scripts || {},
    };
  });
}

function loadTsconfigs() {
  return findTsconfigFiles().map((file) => {
    const json = readJson(file);
    return {
      file,
      relFile: toPosix(path.relative(ROOT, file)),
      dir: path.dirname(file),
      relDir: toPosix(path.relative(ROOT, path.dirname(file))) || '.',
      json,
      extends: json.extends,
      references: (json.references || []).map((ref) => ref.path),
      compilerOptions: json.compilerOptions || {},
    };
  });
}

function workspacePackages() {
  return loadPackages().filter((pkg) => pkg.relDir !== '.');
}

function packageManagerName() {
  if (process.env.npm_execpath && process.env.npm_execpath.includes('pnpm')) return 'pnpm';
  const rootPkg = path.join(ROOT, 'package.json');
  if (fs.existsSync(rootPkg)) {
    const packageManager = readJson(rootPkg).packageManager || '';
    if (packageManager.startsWith('pnpm@')) return 'pnpm';
  }
  if (fs.existsSync(path.join(ROOT, 'pnpm-workspace.yaml')) || fs.existsSync(path.join(ROOT, 'pnpm-lock.yaml'))) {
    return 'pnpm';
  }
  return 'npm';
}

function packageManagerCommand() {
  const name = packageManagerName();
  if (name === 'pnpm') return process.platform === 'win32' ? 'corepack.cmd' : 'corepack';
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

function packageManagerArgs(args) {
  return packageManagerName() === 'pnpm' ? ['pnpm', ...args] : args;
}

function packageManagerEnv(env = {}) {
  if (process.platform !== 'win32' || packageManagerName() !== 'pnpm') return env;
  const nodeOptions = env.NODE_OPTIONS || process.env.NODE_OPTIONS || '';
  if (nodeOptions.includes('--use-system-ca')) return env;
  return { ...env, NODE_OPTIONS: `${nodeOptions} --use-system-ca`.trim() };
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || ROOT,
    stdio: options.stdio || 'inherit',
    shell: process.platform === 'win32' && /\.cmd$/i.test(command),
    env: { ...process.env, ...options.env },
  });
  if (result.error) throw result.error;
  return result.status || 0;
}

function runPackageManager(args, options = {}) {
  return run(packageManagerCommand(), packageManagerArgs(args), {
    ...options,
    env: packageManagerEnv(options.env),
  });
}

function internalDependencyGraph(packages = workspacePackages()) {
  const names = new Map(packages.map((pkg) => [pkg.name, pkg]));
  const graph = {};
  for (const pkg of packages) {
    const allDeps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
      ...pkg.peerDependencies,
      ...pkg.optionalDependencies,
    };
    graph[pkg.name] = Object.keys(allDeps).filter((dep) => names.has(dep)).sort();
  }
  return graph;
}

function topologicalOrder(graph) {
  const visiting = new Set();
  const visited = new Set();
  const order = [];
  const cycles = [];

  function visit(node, stack = []) {
    if (visited.has(node)) return;
    if (visiting.has(node)) {
      cycles.push([...stack.slice(stack.indexOf(node)), node]);
      return;
    }
    visiting.add(node);
    for (const dep of graph[node] || []) visit(dep, [...stack, node]);
    visiting.delete(node);
    visited.add(node);
    order.push(node);
  }

  for (const node of Object.keys(graph).sort()) visit(node);
  return { order, cycles };
}

module.exports = {
  ROOT,
  toPosix,
  readJson,
  writeJson,
  findPackageFiles,
  findTsconfigFiles,
  loadPackages,
  loadTsconfigs,
  workspacePackages,
  packageManagerName,
  packageManagerCommand,
  packageManagerArgs,
  packageManagerEnv,
  runPackageManager,
  run,
  internalDependencyGraph,
  topologicalOrder,
};
