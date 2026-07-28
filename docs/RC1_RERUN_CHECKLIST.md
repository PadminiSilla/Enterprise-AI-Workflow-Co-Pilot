# RC-1 Rerun Checklist

Updated: 2026-05-31

## Target Score

Target: `>= 80/100`

Promotion target: `>= 90/100` with no required gate failures.

## Pass/Fail Matrix

| Gate | Command | Required For 80 |
| --- | --- | --- |
| Environment prerequisites | `corepack pnpm run rc1:env` | Yes |
| Frozen install | `corepack pnpm install --frozen-lockfile` | Yes |
| Workspace graph | `corepack pnpm run repo:verify` | Yes |
| TypeScript validation | `corepack pnpm run typecheck` | Yes |
| Workspace build | `corepack pnpm run build:workspaces` | Yes |
| Workspace tests | `corepack pnpm run test:workspaces` | Yes |
| Docker/Helm validation | `corepack pnpm run rc1:deploy` | Yes |
| Docker stack start | `corepack pnpm run rc1:validate` | Yes |
| Golden Path | `corepack pnpm run demo:golden-path:verify` | Yes |
| E2E suite | `corepack pnpm run test:e2e:platform` | Yes |
| Preview deployment | `corepack pnpm run rc1:deploy:preview` | Required for promotion |

## Rerun Workflow

```powershell
corepack pnpm run rc1:env
corepack pnpm install --frozen-lockfile
corepack pnpm run rc1:validate
corepack pnpm run rc1:report
```

## Expected Remediation Outcome

After fixing Node, Docker, Helm, kubectl, Git, OpenSSL, TLS trust, and dependency installation instability:

- Environment checks should pass.
- Install should complete with `--frozen-lockfile`.
- Workspace validation should remain at `0` issues.
- TypeScript/build/test gates should execute rather than be skipped.
- Deployment verification should pass Docker Compose config and Helm lint/template.
- Golden Path should run against a started local platform.
- Preview deployment should complete in dry-run or preview namespace mode.

## Decision Rule

RC-1 is not ready if any required gate is failed, skipped, or timed out. A skipped gate is treated as not proven and reduces the score.
