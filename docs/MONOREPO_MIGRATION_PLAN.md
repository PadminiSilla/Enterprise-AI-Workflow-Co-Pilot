# Monorepo Migration Plan

Updated: 2026-05-31

## Package Manager Contract

- Use `pnpm@11.5.0`, pinned in root `package.json`.
- Use Node `20.x` or `22.x`; Node `24.x` is outside the supported range for this repo.
- Use root `pnpm-workspace.yaml` as the only workspace and dependency-catalog source of truth.
- Commit `pnpm-lock.yaml` and install with `--frozen-lockfile` on fresh machines and CI.
- Do not add `package-lock.json`, `yarn.lock`, or per-workspace lockfiles.
- Keep `.npmrc` strict SSL enabled; fix trust stores rather than disabling TLS validation.

## Fresh Machine Flow

```powershell
node --version
corepack enable
$env:NODE_OPTIONS="--use-system-ca"
corepack pnpm --version
corepack pnpm install --frozen-lockfile
corepack pnpm run repo:verify
corepack pnpm run typecheck
corepack pnpm run test:workspaces
corepack pnpm run platform:start
corepack pnpm run demo:golden-path:verify
corepack pnpm run validate:deploy
```

## Migration Phases

1. Workspace contract: root `pnpm-workspace.yaml`, pinned `packageManager`, root lockfile, no alternate package-manager lockfiles.
2. TypeScript graph: root solution references for every workspace, composite projects enabled, internal workspace references generated from manifests.
3. Dependency catalog: shared dependency ranges centralized in `pnpm-workspace.yaml`; manifests use `catalog:` or `workspace:` only.
4. TLS remediation: Windows and CI guides require system CA trust and strict SSL.
5. Verification pipeline: `repo:verify`, `repo:validate`, `typecheck`, workspace tests, Golden Path, and deploy validation.
6. Readiness reporting: generated reports under `docs/reports` plus this migration plan and `docs/PLATFORM_READINESS_REPORT.md`.

## Validation Scripts

- `node scripts/stabilize-monorepo.js`: normalizes manifests and TypeScript references.
- `node scripts/verify-monorepo.js`: validates package-manager contract, dependency catalog usage, workspace graph, cycles, and TypeScript references.
- `node scripts/validate-repository.js`: validates repository structure and expected platform artifacts.
- `node scripts/deploy-validation.js`: validates repository/bootstrap state and reports missing Helm/Docker prerequisites cleanly.
