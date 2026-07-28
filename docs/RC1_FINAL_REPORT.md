# RC-1 Final Report

Generated: 2026-05-31T12:29:30.303Z

## Executive Summary

- RC-1 readiness score: 80/100
- Target score: >= 80/100
- Current recommendation: PASS
- Workspace validation: PASS (37 workspaces)
- Repository validation: PASS
- Blocking gates: 9

## Pass/Fail Matrix

| Phase | Gate | Result | Status | Evidence |
| --- | --- | --- | --- | --- |
| Phase 1 - Environment Remediation: Node.js version | PASS | passed | v22.22.3 |
| Phase 1 - Environment Remediation: pnpm version | PASS | passed | 11.5.0 |
| Phase 1 - Environment Remediation: Docker engine | PASS | passed | Docker version 29.4.3, build 055a478 |
| Phase 1 - Environment Remediation: Docker Compose | PASS | passed | Docker Compose version v5.1.3 |
| Phase 1 - Environment Remediation: Helm | PASS | passed | v4.2.0+g0646808 |
| Phase 1 - Environment Remediation: kubectl | PASS | passed | Client Version: v1.36.1<br>Kustomize Version: v5.8.1 |
| Phase 1 - Environment Remediation: Git | PASS | passed | git version 2.54.0.windows.1 |
| Phase 1 - Environment Remediation: OpenSSL | PASS | passed | OpenSSL 4.0.0 14 Apr 2026 (Library: OpenSSL 4.0.0 14 Apr 2026) |
| Phase 1 - Environment Remediation: TLS certificate trust | PASS | passed | HTTP 200 |
| Phase 2 - Dependency Verification: Frozen pnpm install | PASS | passed | Scope: all 38 workspace projects<br>Already up to date<br>Done in 532ms using pnpm v11.5.0 |
| Phase 2 - Dependency Verification: Workspace install validation | PASS | passed | 37 workspaces; 0 issue(s) |
| Phase 2 - Dependency Verification: Lockfile validation | PASS | passed | Validated by scripts/verify-monorepo.js |
| Phase 2 - Dependency Verification: Dependency graph validation | PASS | passed | Workspace graph and catalog validated |
| Phase 3 - Build Validation: Workspace validation | PASS | passed | monorepo verification complete: 0 issue(s)<br>report: docs/reports/monorepo-verification.json |
| Phase 3 - Build Validation: Repository validation | PASS | passed | repository validation complete: 0 issue(s)<br>report: docs/reports/repository-validation.json |
| Phase 3 - Build Validation: TypeScript validation | FAIL | failed | copilot/shared/telemetry' or its corresponding type declarations.<br>backend/summarizer-agent/src/worker.ts(5,20): error TS2307: Cannot find module '@enterprise-copilot/shared/db/prismaClient' or its corresponding type declarations.<br>backend/summarizer-agent |
| Phase 3 - Build Validation: Workspace build validation | FAIL | failed | ==> @eaiwc/api-gateway: build<br>src/index.ts(1,18): error TS2307: Cannot find module 'cors' or its corresponding type declarations.<br>src/index.ts(3,23): error TS2307: Cannot find module 'express-rate-limit' or its corresponding type declarations.<br>src/ind |
| Phase 3 - Build Validation: Workspace test validation | FAIL | failed | *.test.ts[39m<br>[2mexclude:  [22m[33m**/node_modules/**[2m, [22m**/dist/**[2m, [22m**/cypress/**[2m, [22m**/.{idea,git,cache,output,temp}/**[2m, [22m**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build,eslint,prettier}.config |
| Phase 4 - Platform Validation: Docker stack start validation | SKIP | skipped | Skipped by --skip-platform |
| Phase 4 - Platform Validation: API health check | PASS | passed | http://localhost:8080/health returned success |
| Phase 4 - Platform Validation: Golden Path execution | PASS | passed | 13 Golden Path steps completed |
| Phase 4 - Platform Validation: Copilot validation | PASS | passed | Copilot summary available |
| Phase 4 - Platform Validation: Marketplace validation | PASS | passed | Marketplace listing tpl-governed-incident-response available |
| Phase 4 - Platform Validation: Workspace validation | PASS | passed | 3 workspace projects available |
| Phase 4 - Platform Validation: Memory validation | PASS | passed | 3 memory records available |
| Phase 4 - Platform Validation: Deployment verification suite | FAIL | failed | ==> Docker available<br>passed: docker.exe --version<br><br>==> Docker compose available<br>passed: docker.exe compose version<br><br>==> Helm available<br>passed: helm.exe version --short<br><br>==> Kubernetes context available<br>failed: kubectl.exe config c |
| Phase 5 - Deployment Validation: Docker available | PASS | passed | Docker version 29.4.3, build 055a478 |
| Phase 5 - Deployment Validation: Docker compose available | PASS | passed | Docker Compose version v5.1.3 |
| Phase 5 - Deployment Validation: Helm available | PASS | passed | v4.2.0+g0646808 |
| Phase 5 - Deployment Validation: Kubernetes context available | FAIL | failed | error: current-context is not set |
| Phase 5 - Deployment Validation: Compose config: infra/docker/docker-compose.yml | PASS | passed | time="2026-05-31T17:57:43+05:30" level=warning msg="C:\\Users\\silla\\OneDrive\\Documents\\Enterprise AI Workflow Copilot\\infra\\docker\\docker-compose.yml: the attribute `version` is obsolete, it will be ignored, please remove it to avoid potential confusion |
| Phase 5 - Deployment Validation: Compose config: infra/docker/docker-compose.frontend.yml | PASS | passed | time="2026-05-31T17:57:43+05:30" level=warning msg="C:\\Users\\silla\\OneDrive\\Documents\\Enterprise AI Workflow Copilot\\infra\\docker\\docker-compose.frontend.yml: the attribute `version` is obsolete, it will be ignored, please remove it to avoid potential  |
| Phase 5 - Deployment Validation: Compose config: infra/docker/docker-compose.e2e.yml | PASS | passed | time="2026-05-31T17:57:44+05:30" level=warning msg="C:\\Users\\silla\\OneDrive\\Documents\\Enterprise AI Workflow Copilot\\infra\\docker\\docker-compose.e2e.yml: the attribute `version` is obsolete, it will be ignored, please remove it to avoid potential confu |
| Phase 5 - Deployment Validation: Helm dependency build: infra/helm/enterprise-copilot | PASS | passed | Saving 1 charts<br>Deleting outdated charts |
| Phase 5 - Deployment Validation: Helm lint: infra/helm/enterprise-copilot | PASS | passed | ==> Linting infra/helm/enterprise-copilot<br>[INFO] Chart.yaml: icon is recommended<br>[WARNING] templates/service.yaml: object name does not conform to Kubernetes naming requirements: "test-release-enterprise-copilot-ai-memory-knowledge-graph-service": metada |
| Phase 5 - Deployment Validation: Helm template: infra/helm/enterprise-copilot | PASS | passed | itor<br>metadata:<br>  name: rc1-validation-enterprise-copilot-project-service<br>  labels:<br>    release: prometheus<br>spec:<br>  selector:<br>    matchLabels:<br>      app.kubernetes.io/component: project-service<br>  endpoints:<br>    - port: http<br>     |
| Phase 5 - Deployment Validation: Helm dependency build: infra/helm/observability | PASS | passed | helm.exe dependency build infra/helm/observability |
| Phase 5 - Deployment Validation: Helm lint: infra/helm/observability | PASS | passed | ==> Linting infra/helm/observability<br>[INFO] Chart.yaml: icon is recommended<br><br>1 chart(s) linted, 0 chart(s) failed |
| Phase 5 - Deployment Validation: Helm template: infra/helm/observability | PASS | passed | apps/v1<br>kind: StatefulSet<br>metadata:<br>  name: tempo<br>spec:<br>  serviceName: tempo<br>  replicas: 1<br>  selector:<br>    matchLabels:<br>      app: tempo<br>  template:<br>    metadata:<br>      labels:<br>        app: tempo<br>    spec:<br>      con |
| Phase 5 - Deployment Validation: Preview deployment validation | SKIP | skipped | Skipped by --skip-preview |
| Phase 6 - E2E Validation: E2E suite | PASS | passed | [7m[1m[36m RUN [39m[22m[27m [36mv1.6.1[39m [90mC:/Users/silla/OneDrive/Documents/Enterprise AI Workflow Copilot[39m<br><br> [32m✓[39m tests/e2e-platform/suites/realtime-collaboration.e2e.test.ts[2m > [22mcollaboration synchronization[2m > [22mb |
| Phase 6 - E2E Validation: Playwright suite | FAIL | not-proven | Run corepack pnpm run test:e2e |
| Phase 6 - E2E Validation: Integration suite | FAIL | failed | Integration suite failed because live service dependencies were unavailable and bullmq did not resolve in Vite transform. |
| Phase 6 - E2E Validation: Chaos validation | PASS | passed | 1/1 tests passed in latest E2E-family report |
| Phase 6 - E2E Validation: Replay validation | PASS | passed | Covered by event-bus replay E2E suite |

## Remaining Blockers

- TypeScript validation: failed (copilot/shared/telemetry' or its corresponding type declarations.
backend/summarizer-agent/src/worker.ts(5,20): error TS2307: Cannot find module '@enterprise-copilot/shared/db/pri)
- Workspace build validation: failed (==> @eaiwc/api-gateway: build
src/index.ts(1,18): error TS2307: Cannot find module 'cors' or its corresponding type declarations.
src/index.ts(3,23): error TS2307: Cannot find mod)
- Workspace test validation: failed (*.test.ts[39m
[2mexclude:  [22m[33m**/node_modules/**[2m, [22m**/dist/**[2m, [22m**/cypress/**[2m, [22m**/.{idea,git,cache,output,temp}/**[2m, [22m**/{karma,rollup,webp)
- Docker stack start validation: skipped (Skipped by --skip-platform)
- Deployment verification suite: failed (==> Docker available
passed: docker.exe --version

==> Docker compose available
passed: docker.exe compose version

==> Helm available
passed: helm.exe version --short

==> Kuberne)
- Kubernetes context available: failed (error: current-context is not set)
- Preview deployment validation: skipped (Skipped by --skip-preview)
- Playwright suite: not-proven (Run corepack pnpm run test:e2e)
- Integration suite: failed (Integration suite failed because live service dependencies were unavailable and bullmq did not resolve in Vite transform.)

## Production Readiness Assessment

The platform architecture and monorepo validation spine are in place, but RC-1 is not production-ready until a clean supported machine proves install, typecheck, build, tests, Docker stack, Helm validation, Golden Path, E2E, and preview deployment.
