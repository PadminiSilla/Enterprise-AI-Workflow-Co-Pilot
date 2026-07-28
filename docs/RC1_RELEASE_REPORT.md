# RC-1 Release Report

Generated: 2026-05-31T12:28:40.013Z

## Summary

- Release candidate: RC-1
- Status: failed
- Score: 50/100
- Readiness: Validation incomplete

## Environment Readiness

| Check | Status | Evidence |
| --- | --- | --- |
| Node version | passed | v22.22.3; expected >=20.12.0 <23 |
| pnpm version | passed | 11.5.0 |
| Docker | passed | Docker version 29.4.3, build 055a478 |
| Docker compose | passed | Docker Compose version v5.1.3 |
| Helm | passed | v4.2.0+g0646808 |
| Kubernetes context | failed | error: current-context is not set |
| TLS registry trust | passed | HTTP 200 |

## Validation Gates

| Check | Status | Evidence |
| --- | --- | --- |
| Frozen pnpm install | passed | Scope: all 38 workspace projects<br>Already up to date<br>Done in 532ms using pnpm v11.5.0 |
| Workspace validation | passed | monorepo verification complete: 0 issue(s)<br>report: docs/reports/monorepo-verification.json |
| Repository validation | passed | repository validation complete: 0 issue(s)<br>report: docs/reports/repository-validation.json |
| TypeScript validation | failed | copilot/shared/telemetry' or its corresponding type declarations.<br>backend/summarizer-agent/src/worker.ts(5,20): error TS2307: Cannot find module '@enterprise-copilot/shared/db/prismaClient' or its corresponding type declarations.<br>backend/summarizer-agent/src/worker.ts(6,28): error TS2307: Cann |
| Workspace build validation | failed | ==> @eaiwc/api-gateway: build<br>src/index.ts(1,18): error TS2307: Cannot find module 'cors' or its corresponding type declarations.<br>src/index.ts(3,23): error TS2307: Cannot find module 'express-rate-limit' or its corresponding type declarations.<br>src/index.ts(4,20): error TS2307: Cannot find m |
| Workspace test validation | failed | *.test.ts[39m<br>[2mexclude:  [22m[33m**/node_modules/**[2m, [22m**/dist/**[2m, [22m**/cypress/**[2m, [22m**/.{idea,git,cache,output,temp}/**[2m, [22m**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build,eslint,prettier}.config.*[39m<br>[2mwatch exclude:  [22m[33 |
| Deployment verification suite | failed | ==> Docker available<br>passed: docker.exe --version<br><br>==> Docker compose available<br>passed: docker.exe compose version<br><br>==> Helm available<br>passed: helm.exe version --short<br><br>==> Kubernetes context available<br>failed: kubectl.exe config current-context<br><br>==> Compose config |
| Docker stack start validation | skipped | Skipped by --skip-platform |
| Golden Path validation | skipped | Skipped by --skip-platform |
| E2E suite | passed | [7m[1m[36m RUN [39m[22m[27m [36mv1.6.1[39m [90mC:/Users/silla/OneDrive/Documents/Enterprise AI Workflow Copilot[39m<br><br> [32m✓[39m tests/e2e-platform/suites/realtime-collaboration.e2e.test.ts[2m > [22mcollaboration synchronization[2m > [22mbroadcasts workspace mutations across rea |
| Preview deployment validation | skipped | Skipped by --skip-preview |

## Blocking Failures

- Kubernetes context: failed
- TypeScript validation: failed
- Workspace build validation: failed
- Workspace test validation: failed
- Deployment verification suite: failed
- Docker stack start validation: skipped (Skipped by --skip-platform)
- Golden Path validation: skipped (Skipped by --skip-platform)
- Preview deployment validation: skipped (Skipped by --skip-preview)

## Operational Decision

RC-1 can be promoted only when fresh install, workspace validation, TypeScript validation, workspace build, tests, Docker stack, Helm validation, Golden Path, E2E, and preview deployment are all passing on a clean supported machine.
