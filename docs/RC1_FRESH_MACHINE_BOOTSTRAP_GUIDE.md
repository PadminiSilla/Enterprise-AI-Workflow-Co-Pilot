# RC-1 Fresh-Machine Bootstrap Guide

Updated: 2026-05-31

## Goal

Prove the platform is deployable, buildable, testable, and usable on a clean machine.

## Prerequisites

Complete `docs/RC1_WINDOWS_SETUP_GUIDE.md` or equivalent Linux/macOS setup first.

Required tools:

- Node.js `20.x` or `22.x`
- Corepack and pnpm `11.5.0`
- Docker and Docker Compose
- Helm
- kubectl with preview-cluster access
- Git
- Trusted TLS certificates

## Automated Fresh-Machine Validation

```powershell
.\scripts\fresh-machine-validation.ps1 `
  -RepoUrl "https://github.com/<org>/<repo>.git" `
  -WorkspaceRoot "$HOME\rc1-validation"
```

Use these switches when validating a narrower environment:

```powershell
.\scripts\fresh-machine-validation.ps1 `
  -RepoUrl "https://github.com/<org>/<repo>.git" `
  -SkipPreview `
  -SkipGoldenPath
```

Skipped gates lower the RC-1 score because they are not proven.

## Manual Flow

```powershell
git clone https://github.com/<org>/<repo>.git
cd <repo>
corepack enable
corepack prepare pnpm@11.5.0 --activate
corepack pnpm run rc1:env
corepack pnpm install --frozen-lockfile
corepack pnpm run repo:verify
corepack pnpm run typecheck
corepack pnpm run build:workspaces
corepack pnpm run test:workspaces
corepack pnpm run rc1:deploy
corepack pnpm run platform:start
corepack pnpm run demo:golden-path:verify
corepack pnpm run test:e2e:platform
corepack pnpm run rc1:deploy:preview
corepack pnpm run rc1:validate
corepack pnpm run rc1:report
```

## Evidence

- `docs/reports/rc1-environment-remediation.json`
- `docs/reports/rc1-validation-results.json`
- `docs/reports/deployment-verification-suite.json`
- `docs/RC1_RELEASE_REPORT.md`
- `docs/RC1_RELEASE_READINESS_DASHBOARD.md`
