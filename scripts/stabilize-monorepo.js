const path = require('path');
const { loadPackages, loadTsconfigs, toPosix, writeJson } = require('./platform-utils');

const catalogDependencies = new Set([
  '@excalidraw/excalidraw',
  '@fastify/cookie',
  '@fastify/cors',
  '@fastify/csrf',
  '@fastify/csrf-protection',
  '@fastify/helmet',
  '@fastify/http-proxy',
  '@fastify/jwt',
  '@fastify/rate-limit',
  '@fastify/swagger',
  '@fastify/swagger-ui',
  '@fastify/websocket',
  '@opentelemetry/api',
  '@opentelemetry/auto-instrumentations-node',
  '@opentelemetry/exporter-trace-otlp-http',
  '@opentelemetry/instrumentation-express',
  '@opentelemetry/instrumentation-http',
  '@opentelemetry/resources',
  '@opentelemetry/sdk-node',
  '@opentelemetry/sdk-trace-node',
  '@opentelemetry/semantic-conventions',
  '@playwright/test',
  '@prisma/client',
  '@tanstack/react-query',
  '@types/bcrypt',
  '@types/cors',
  '@types/d3',
  '@types/express',
  '@types/jsonwebtoken',
  '@types/node',
  '@types/pg',
  '@types/react',
  '@types/react-dom',
  '@types/swagger-ui-express',
  '@types/ws',
  '@typescript-eslint/eslint-plugin',
  '@typescript-eslint/parser',
  'autoprefixer',
  'bcrypt',
  'bullmq',
  'clsx',
  'cors',
  'd3',
  'eslint',
  'eslint-config-next',
  'express',
  'express-rate-limit',
  'fastify',
  'fastify-plugin',
  'helmet',
  'husky',
  'ioredis',
  'jsonwebtoken',
  'lint-staged',
  'lucide-react',
  'neo4j-driver',
  'next',
  'node-fetch',
  'openai',
  'pg',
  'pino',
  'pino-http',
  'pino-pretty',
  'postcss',
  'prettier',
  'prisma',
  'prom-client',
  'react',
  'react-dom',
  'react-hot-toast',
  'reactflow',
  'recharts',
  'redis',
  'swagger-ui-express',
  'tailwindcss',
  'testcontainers',
  'ts-node',
  'tsx',
  'typescript',
  'uuid',
  'vitest',
  'ws',
  'yjs',
  'zod',
  'zustand',
]);

function sortObject(value) {
  if (!value) return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
}

for (const pkg of loadPackages().filter((item) => !item.relDir.includes('node_modules'))) {
  const json = pkg.json;

  if (pkg.relDir === '.') {
    json.packageManager = 'pnpm@11.5.0';
    json.engines = { node: '>=20.12.0 <23' };
    json.scripts = {
      ...json.scripts,
      bootstrap: 'node scripts/bootstrap.js',
      'bootstrap:check': 'node scripts/bootstrap.js --check',
      'lockfile:refresh': 'pnpm install --lockfile-only',
      'repo:validate': 'node scripts/validate-repository.js',
      'repo:verify': 'node scripts/verify-monorepo.js',
      'verify:build': 'pnpm run build',
      'verify:typecheck': 'pnpm run typecheck',
      'verify:workspaces': 'pnpm run repo:verify',
      'verify:pipeline':
        'pnpm run repo:verify && pnpm run typecheck && pnpm run test:workspaces && pnpm run validate:deploy',
      lint: 'pnpm -r --if-present run lint',
      test: 'node tests/smoke/smoke-test.js && pnpm -r --if-present run test',
      'dev:api': 'pnpm --filter @eaiwc/api-gateway run dev',
      'dev:auth': 'pnpm --filter auth-service run dev',
      'dev:authorization': 'pnpm --filter authorization-service run dev',
      'dev:collaboration': 'pnpm --filter realtime-collaboration-service run dev',
      'dev:bff': 'pnpm --filter orchestration-bff-service run dev',
      'dev:memory': 'pnpm --filter ai-memory-knowledge-graph-service run dev',
      'dev:users': 'pnpm --filter user-service run dev',
      'dev:planning-optimization': 'pnpm --filter autonomous-planning-optimization-engine run dev',
      'dev:console': 'pnpm --filter enterprise-console run dev',
    };
  } else {
    json.private = true;
  }

  for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
    if (!json[field]) continue;
    for (const dep of Object.keys(json[field])) {
      if (catalogDependencies.has(dep)) json[field][dep] = 'catalog:';
    }
    json[field] = sortObject(json[field]);
  }

  writeJson(pkg.file, json);
}

const packages = loadPackages().filter((item) => !item.relDir.includes('node_modules'));
const workspaceByName = new Map(packages.filter((pkg) => pkg.relDir !== '.').map((pkg) => [pkg.name, pkg]));
const tsconfigByDir = new Map(
  loadTsconfigs()
    .filter((cfg) => !cfg.relDir.includes('node_modules'))
    .map((cfg) => [cfg.relDir, cfg]),
);

const rootTsconfig = tsconfigByDir.get('.');
if (rootTsconfig) {
  rootTsconfig.json.files = [];
  rootTsconfig.json.references = packages
    .filter((pkg) => pkg.relDir !== '.' && tsconfigByDir.has(pkg.relDir))
    .map((pkg) => ({ path: `./${pkg.relDir}` }))
    .sort((a, b) => a.path.localeCompare(b.path));
  writeJson(rootTsconfig.file, rootTsconfig.json);
}

for (const pkg of packages.filter((item) => item.relDir !== '.')) {
  const tsconfig = tsconfigByDir.get(pkg.relDir);
  if (!tsconfig) continue;

  const json = tsconfig.json;
  json.compilerOptions = json.compilerOptions || {};

  if (pkg.scripts.build || pkg.scripts['type-check'] || pkg.scripts.typecheck) {
    json.compilerOptions.composite = true;
    if (json.compilerOptions.noEmit !== true) {
      json.compilerOptions.declaration = true;
      json.compilerOptions.declarationMap = true;
    }
  }

  const internalDeps = Object.keys({
    ...pkg.dependencies,
    ...pkg.devDependencies,
    ...pkg.peerDependencies,
    ...pkg.optionalDependencies,
  })
    .filter((dep) => workspaceByName.has(dep) && tsconfigByDir.has(workspaceByName.get(dep).relDir))
    .map((dep) => {
      const depPkg = workspaceByName.get(dep);
      return { path: toPosix(path.relative(pkg.dir, depPkg.dir)) };
    })
    .sort((a, b) => a.path.localeCompare(b.path));

  if (internalDeps.length) json.references = internalDeps;
  else delete json.references;

  writeJson(tsconfig.file, json);
}

console.log('monorepo package manifests and TypeScript project references normalized');
