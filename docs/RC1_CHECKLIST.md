# RC-1 Validation Checklist

Updated: 2026-05-31

## Clean Machine Setup

- Node `20.x` or `22.x` is installed.
- Corepack is enabled.
- `corepack pnpm --version` returns `11.5.0`.
- Windows and enterprise runners set `NODE_OPTIONS=--use-system-ca`.
- Docker Desktop or Docker Engine is installed and running.
- Helm is installed.
- `kubectl config current-context` points at the preview-capable cluster.
- Enterprise CA certificates are installed in the OS trust store when TLS interception is present.

## Required RC-1 Gates

- `corepack pnpm install --frozen-lockfile`
- `corepack pnpm run repo:verify`
- `corepack pnpm run typecheck`
- `corepack pnpm run build:workspaces`
- `corepack pnpm run test:workspaces`
- `corepack pnpm run rc1:deploy`
- `corepack pnpm run platform:start`
- `corepack pnpm run demo:golden-path:verify`
- `corepack pnpm run test:e2e:platform`
- Preview deployment dry run and smoke validation

## Evidence Artifacts

- `docs/reports/rc1-validation-results.json`
- `docs/reports/deployment-verification-suite.json`
- `docs/RC1_RELEASE_REPORT.md`
- `docs/RC1_RELEASE_READINESS_DASHBOARD.md`

## Pass Criteria

RC-1 is releasable only when the score is at least `90/100` and all required gates pass on a clean machine.
