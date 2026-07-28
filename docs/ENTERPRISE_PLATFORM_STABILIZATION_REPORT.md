# Enterprise Platform Stabilization Report

Generated: 2026-05-29

## Executive Summary

The platform is architecturally broad, but it is not yet operationally buildable as a single enterprise product. The current blockers are install determinism, TypeScript project-reference drift, package version drift, partial workspace installs, and TLS/proxy trust configuration.

The immediate stabilization target is not new feature work. It is a reproducible supply chain and a deterministic build graph:

1. Adopt one package manager and one root lockfile.
2. Normalize all workspaces into the root build graph.
3. Make TypeScript project references complete and composite.
4. Replace ad hoc workspace installs with root-only installs.
5. Add preflight validation before CI, Docker, Helm, and E2E execution.

Machine-readable audit output is generated at `docs/reports/repository-validation.json` by:

```powershell
node scripts\validate-repository.js
```

## Phase 1: Monorepo Audit

### Workspace Inventory

The root workspace globs are:

```json
[
  "backend/*",
  "frontend/apps/*",
  "frontend/libs/*"
]
```

Detected first-party workspaces: 35.

Core platform services detected:

| Area | Workspace |
| --- | --- |
| API gateway | `backend/api-gateway` |
| Authentication | `backend/auth-service` |
| Authorization | `backend/authorization-service` |
| Workflow runtime | `backend/workflow-runtime-engine` |
| Workflow compiler | `backend/workflow-compiler-service` |
| Event bus | `backend/universal-event-bus-service` |
| Agent registry | `backend/agent-registry-service` |
| Collaboration | `backend/realtime-collaboration-service` |
| Memory graph | `backend/ai-memory-knowledge-graph-service` |
| Planning optimization | `backend/autonomous-planning-optimization-engine` |
| BFF | `backend/orchestration-bff-service` |
| Frontend console | `frontend/apps/enterprise-console` |
| Shared library | `backend/shared` |
| Agent library | `backend/agents` |

Additional backend workspaces include analytics, email intelligence, meeting intelligence, diagram agent, project, tenant, user, RAG, orchestration engine, and individual agents.

### Dependency Graph

Current internal package dependency graph is shallow:

```text
analytics-service -> @enterprise-copilot/shared
diagram-agent-service -> @enterprise-copilot/shared
email-intelligence-service -> @enterprise-copilot/shared
integration-service -> @enterprise-copilot/shared
meeting-intelligence-service -> @enterprise-copilot/shared
orchestration-engine -> @enterprise-copilot/agents, @enterprise-copilot/shared
project-service -> @enterprise-copilot/shared
user-service -> @enterprise-copilot/shared
```

No circular first-party package dependency was detected by package metadata. Source-level runtime coupling still needs API-contract validation because many services communicate by HTTP, Redis, queues, and database side effects rather than package imports.

### TypeScript Project References

The root `tsconfig.json` references only part of the repo. Missing or incomplete references currently prevent `tsc -b` from representing the product.

High-priority missing root references:

| Workspace | Issue |
| --- | --- |
| `backend/authorization-service` | Not referenced by root `tsconfig.json` |
| `backend/orchestration-bff-service` | Not referenced by root `tsconfig.json` |
| `backend/realtime-collaboration-service` | Not referenced by root `tsconfig.json` |
| `backend/ai-memory-knowledge-graph-service` | Not referenced by root `tsconfig.json` |
| `frontend/apps/enterprise-console` | Not referenced by root `tsconfig.json` |

Buildable workspaces also need `compilerOptions.composite=true`. Several services have `build` scripts but are not composite.

### Duplicate Dependency Versions

Version drift exists in libraries that affect build output, runtime behavior, or generated clients:

| Dependency | Current drift |
| --- | --- |
| `typescript` | `^5.3.3`, `^5.4.0`, `^5.6.0` |
| `@types/node` | `^20.10.6`, `^20.12.0`, `^20.14.0` |
| `zod` | `^3.22.4`, `^3.23.8` |
| `ioredis` | `^5.3.2`, `^5.4.1` |
| `bullmq` | `^1.87.0`, `^2.13.0`, `^5.7.0` |
| `@prisma/client` | `^5.0.0`, `^5.8.0`, `^5.14.0` |
| `prisma` | `^5.8.0`, `^5.14.0` |
| `pino` | `^8.17.2`, `^8.21.0` |
| OpenTelemetry packages | mixed `0.38.x`, `0.47.x`, and API `1.0.x/1.7.x` |

### Service Dependency Matrix

| Service | Shared package | Redis/Queue | Database/Prisma | OpenTelemetry | Dockerfile | Health verification |
| --- | --- | --- | --- | --- | --- | --- |
| `auth-service` | No metadata dep | Likely | Prisma | Yes | Yes | Required |
| `authorization-service` | No metadata dep | Redis | Migration script | Yes | Yes | Required |
| `workflow-runtime-engine` | No metadata dep | BullMQ/Redis | No direct Prisma detected | Yes | Yes | Required |
| `workflow-compiler-service` | No metadata dep | BullMQ/Redis | No direct Prisma detected | Yes | Yes | Required |
| `universal-event-bus-service` | No metadata dep | BullMQ/Redis | No direct Prisma detected | Yes | Yes | Required |
| `agent-registry-service` | No metadata dep | Redis | No direct Prisma detected | Yes | Yes | Required |
| `realtime-collaboration-service` | No metadata dep | Redis | Migration script | Yes | Yes | Required |
| `ai-memory-knowledge-graph-service` | No metadata dep | Redis | Migration script | Yes | Yes | Required |
| `autonomous-planning-optimization-engine` | No metadata dep | BullMQ/Redis | No direct Prisma detected | Yes | Yes | Required |
| `orchestration-bff-service` | No metadata dep | Redis | No direct Prisma detected | Yes | Yes | Required |
| `project-service` | `@enterprise-copilot/shared` | No metadata Redis | Prisma | No metadata OTEL | Yes | Required |
| `user-service` | `@enterprise-copilot/shared` | No metadata Redis | Prisma | No metadata OTEL | Yes | Required |
| `frontend/apps/enterprise-console` | Frontend libs not declared | N/A | N/A | N/A | Yes | Required |

### Recommended Repository Structure

Target structure:

```text
.
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  turbo.json
  tsconfig.base.json
  tsconfig.json
  scripts/
    bootstrap.js
    run-workspaces.js
    validate-repository.js
    verify-integration.js
    deploy-validation.js
  backend/
    services/
      auth-service/
      authorization-service/
      workflow-runtime-engine/
      workflow-compiler-service/
      universal-event-bus-service/
      agent-registry-service/
      realtime-collaboration-service/
      ai-memory-knowledge-graph-service/
      autonomous-planning-optimization-engine/
      orchestration-bff-service/
    agents/
    packages/
      shared/
  frontend/
    apps/
      enterprise-console/
    libs/
      auth/
      services/
      ui/
      workflow-designer/
      analytics-widgets/
  infra/
    docker/
    helm/
  tests/
    smoke/
    integration/
    e2e-platform/
```

Do not move directories until install/build stabilization is complete. First normalize package metadata in place, then move with path aliases and CI updates.

## Phase 2: Package Management Strategy

### Recommendation

Use `pnpm` with Turborepo.

Rationale:

| Option | Assessment |
| --- | --- |
| npm | Adequate for simple workspaces, but current repo has no lockfile, partial nested installs, and weaker monorepo caching ergonomics. |
| pnpm | Best immediate fit. Native workspace protocol, strict dependency isolation, fast installs, content-addressed store, strong lockfile determinism. |
| Turborepo | Good task orchestrator for this TypeScript monorepo. Lower adoption cost than Nx and works cleanly with existing package scripts. |
| Nx | Powerful, but migration cost is higher. Consider later if the repo needs generated project graphs, affected testing, and enforceable module boundaries. |

### Target Lockfile Strategy

1. Commit exactly one root `pnpm-lock.yaml`.
2. Remove nested lockfiles and nested `node_modules`.
3. Enforce root-only installation in CI.
4. Use `pnpm install --frozen-lockfile` in CI.
5. Use Renovate or Dependabot grouped updates for platform dependencies.

### Target Caching Strategy

Use these cache layers:

1. pnpm store cache keyed by `pnpm-lock.yaml`.
2. Turborepo local/remote cache keyed by script inputs.
3. Docker BuildKit cache for image builds.
4. Playwright browser cache keyed by Playwright version.
5. Helm chart lint/template cache is optional and low priority.

### Migration Plan

```powershell
corepack enable
corepack prepare pnpm@9.15.0 --activate
pnpm import
pnpm install
pnpm dedupe
```

Then create `pnpm-workspace.yaml`:

```yaml
packages:
  - backend/*
  - frontend/apps/*
  - frontend/libs/*
```

Add root package metadata:

```json
{
  "packageManager": "pnpm@9.15.0"
}
```

CI install command:

```bash
corepack enable
corepack prepare pnpm@9.15.0 --activate
pnpm install --frozen-lockfile
```

## Phase 3: Build Reliability

Generated scripts:

| Command | Purpose |
| --- | --- |
| `npm run bootstrap:check` | Local preflight without installing dependencies |
| `npm run bootstrap` | One-command dependency bootstrap |
| `npm run repo:validate` | Workspace, dependency, TypeScript, Docker, Helm, and API surface scan |
| `npm run build:workspaces` | Topological workspace build |
| `npm run typecheck:workspaces` | Topological workspace type validation across `type-check` and `typecheck` scripts |
| `npm run test:workspaces` | Topological workspace tests |
| `npm run verify:integration` | Health endpoint integration verification |
| `npm run validate:deploy` | Repository, bootstrap, Helm, and Docker compose validation |

One-command setup:

```powershell
npm.cmd run bootstrap
```

One-command build:

```powershell
npm.cmd run build:workspaces
```

One-command test:

```powershell
npm.cmd run test:workspaces
```

One-command deploy validation:

```powershell
npm.cmd run validate:deploy
```

On PowerShell, prefer `npm.cmd` until execution policy is fixed.

## Phase 4: TLS / Registry Remediation

### Current Local Findings

Bootstrap preflight reported:

```text
Node: v24.16.0
npm: 11.13.0
registry: https://registry.npmjs.org/
strict-ssl: true
cafile: null
root lockfile: missing
```

PowerShell also blocks `npm.ps1`, so direct `npm` commands fail with execution policy errors. Use `npm.cmd` or fix execution policy.

### Root Cause Analysis

`UNABLE_TO_VERIFY_LEAF_SIGNATURE` means Node/npm could not build a trusted certificate chain for the TLS certificate presented by the registry or corporate proxy. Common causes:

1. Corporate TLS interception proxy root CA is not trusted by Node.
2. npm `cafile` is missing or points to an invalid CA bundle.
3. Registry URL is redirected through an internal artifact proxy with incomplete certificate chain.
4. Local antivirus/proxy injects a certificate not trusted by Node.
5. CI image lacks enterprise CA certificates.

Do not set `strict-ssl=false` except as a temporary emergency diagnostic. It weakens supply-chain security.

### Registry Verification Commands

```powershell
npm.cmd config get registry
npm.cmd config get strict-ssl
npm.cmd config get cafile
npm.cmd ping --registry=https://registry.npmjs.org/
npm.cmd view typescript version --registry=https://registry.npmjs.org/
```

OpenSSL chain inspection:

```powershell
openssl s_client -showcerts -connect registry.npmjs.org:443 -servername registry.npmjs.org
```

Corporate proxy check:

```powershell
npm.cmd config get proxy
npm.cmd config get https-proxy
[Environment]::GetEnvironmentVariable("HTTPS_PROXY", "User")
[Environment]::GetEnvironmentVariable("NODE_EXTRA_CA_CERTS", "User")
```

### npm Configuration Fixes

Public registry:

```powershell
npm.cmd config set registry https://registry.npmjs.org/
npm.cmd config set strict-ssl true
```

Corporate registry:

```powershell
npm.cmd config set registry https://your-artifact-registry.example.com/npm/
npm.cmd config set strict-ssl true
npm.cmd config set cafile C:\certs\enterprise-root-ca.pem
```

Proxy:

```powershell
npm.cmd config set proxy http://proxy.example.com:8080
npm.cmd config set https-proxy http://proxy.example.com:8080
```

Node CA bundle:

```powershell
[Environment]::SetEnvironmentVariable("NODE_EXTRA_CA_CERTS", "C:\certs\enterprise-root-ca.pem", "User")
$env:NODE_EXTRA_CA_CERTS="C:\certs\enterprise-root-ca.pem"
```

### Windows Remediation

Use `npm.cmd` immediately:

```powershell
npm.cmd install
```

Fix PowerShell execution policy for current user:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Install corporate CA into Windows trust store:

```powershell
certutil -addstore -f Root C:\certs\enterprise-root-ca.cer
```

Export PEM for Node/npm:

```powershell
certutil -encode C:\certs\enterprise-root-ca.cer C:\certs\enterprise-root-ca.pem
npm.cmd config set cafile C:\certs\enterprise-root-ca.pem
```

### CI Remediation

Ubuntu GitHub Actions example:

```yaml
- name: Install enterprise CA
  run: |
    sudo cp .github/certs/enterprise-root-ca.crt /usr/local/share/ca-certificates/enterprise-root-ca.crt
    sudo update-ca-certificates
    echo "NODE_EXTRA_CA_CERTS=/etc/ssl/certs/ca-certificates.crt" >> "$GITHUB_ENV"
    npm config set cafile /etc/ssl/certs/ca-certificates.crt
    npm config set strict-ssl true
```

With pnpm:

```yaml
- run: corepack enable
- run: corepack prepare pnpm@9.15.0 --activate
- run: pnpm install --frozen-lockfile
```

## Phase 5: Repository Validation

Generated validation command:

```powershell
npm.cmd run repo:validate
```

It currently validates:

1. Workspace package discovery.
2. Missing lockfile.
3. Internal workspace dependency validity.
4. Duplicate dependency version drift.
5. Circular package dependencies.
6. Root TypeScript reference coverage.
7. Missing `composite=true` on buildable TS projects.
8. Dockerfile and Docker compose surface discovery.
9. Helm chart discovery.
10. OpenAPI/Swagger surface discovery.

Next validation additions:

1. Parse all OpenAPI specs with `swagger-cli validate` or `redocly lint`.
2. Run `docker compose config --quiet`.
3. Run `helm lint` and `helm template`.
4. Validate required `.env` keys against `.env.example`.
5. Validate service ports against Helm values and compose files.
6. Validate Prisma schemas and generated clients.

## Phase 6: Integration Verification

Generated command:

```powershell
npm.cmd run verify:integration
```

Default health endpoints can be overridden with environment variables:

| Area | Environment variable |
| --- | --- |
| Authentication | `AUTH_HEALTH_URL` |
| Authorization | `AUTHZ_HEALTH_URL` |
| Workflow runtime | `WORKFLOW_RUNTIME_HEALTH_URL` |
| Workflow compiler | `WORKFLOW_COMPILER_HEALTH_URL` |
| Event bus | `EVENT_BUS_HEALTH_URL` |
| Agent registry | `AGENT_REGISTRY_HEALTH_URL` |
| Collaboration | `COLLABORATION_HEALTH_URL` |
| Memory layer | `MEMORY_HEALTH_URL` |
| Autonomous planning | `PLANNING_OPT_HEALTH_URL` |
| BFF | `BFF_HEALTH_URL` |
| Console | `CONSOLE_HEALTH_URL` |

Integration verification checklist:

1. Authentication: login, token refresh, logout, invalid token rejection.
2. Authorization: role evaluation, tenant boundary, permission denial audit.
3. Workflow execution: compile, deploy, execute, retry, cancel, inspect logs.
4. Marketplace: list templates, install workflow, version compatibility.
5. Copilot: prompt request, tool invocation, memory retrieval, trace emission.
6. Collaboration: websocket connect, presence, concurrent edit, reconnect.
7. Event Bus: publish, subscribe, retry, dead-letter, idempotency.
8. Memory Layer: write memory, query graph, tenant isolation, retention policy.
9. Autonomous Planning: plan creation, queue execution, feedback optimization.
10. Observability: metrics, traces, structured logs, alert rules.
11. BFF Layer: frontend contract aggregation, auth propagation, error mapping.
12. Kubernetes: Helm template, rollout, probes, HPA/PDB, secret injection.

## Phase 7: Production Readiness Assessment

### Readiness Score

Overall readiness: 54 / 100.

| Area | Score | Assessment |
| --- | ---: | --- |
| Architecture | 78 | Broad platform decomposition exists. Runtime contracts need hardening. |
| Security | 58 | Auth/authz services exist, but TLS trust, dependency policy, and secret validation need work. |
| Reliability | 45 | Build/install instability blocks reliable delivery. |
| Scalability | 62 | Kubernetes and queues exist; capacity tests and backpressure policies need validation. |
| Observability | 60 | Observability platform exists; trace consistency and SLOs need enforcement. |
| Testing | 40 | Test framework exists but cannot run deterministically until installs/builds are fixed. |
| Deployment | 52 | Helm and CI/CD exist; validation gates are incomplete. |
| Governance | 42 | Dependency ownership, lockfile policy, and API contract governance are weak. |
| Developer Experience | 48 | One-command workflows are being introduced; current setup still has Windows/npm friction. |

### Top 20 Blockers

1. No committed root lockfile.
2. Partial nested `node_modules` across workspaces.
3. TLS CA trust failure for npm registry/proxy.
4. PowerShell blocks `npm.ps1`.
5. Root TypeScript references are incomplete.
6. Many buildable workspaces lack `composite=true`.
7. Mixed `type-check` and `typecheck` script names.
8. Core dependency version drift.
9. Major `bullmq` version drift.
10. Prisma version drift across database-backed services.
11. OpenTelemetry version drift.
12. Some service packages are accidentally publishable.
13. Frontend libraries have empty package manifests.
14. Runtime service contracts are not centrally validated.
15. OpenAPI validation is not yet enforced.
16. Docker compose validation is not yet a required gate.
17. Helm template validation is not yet a required gate.
18. CI uses npm install/ci inconsistently across workflows.
19. Node version is inconsistent between local, CI, and package metadata.
20. E2E cannot be trusted until setup/build/typecheck are deterministic.

### Remediation Roadmap

First 2 weeks:

1. Fix TLS trust and PowerShell npm execution.
2. Choose pnpm and commit `pnpm-lock.yaml`.
3. Delete nested workspace `node_modules`.
4. Normalize root install and CI install.
5. Complete root `tsconfig.json` references.
6. Set `composite=true` for buildable workspaces.
7. Normalize `typecheck` script naming.

Days 15-30:

1. Add Turborepo with build/typecheck/test pipeline.
2. Standardize dependency versions with root overrides.
3. Normalize package privacy.
4. Add API/OpenAPI validation.
5. Add Docker compose and Helm validation gates.
6. Make smoke and integration tests produce stable reports.

Days 31-60:

1. Bring E2E suite into CI with deterministic environments.
2. Add contract tests between BFF, auth, workflow, marketplace, and event bus.
3. Add observability conformance tests.
4. Add queue failure, retry, and dead-letter tests.
5. Add Kubernetes deployment smoke tests.

Days 61-90:

1. Define service SLOs and alert policies.
2. Add load and soak testing for workflow execution and event bus.
3. Add security scanning and SBOM publication.
4. Add release promotion gates from staging to production.
5. Add dependency ownership and upgrade policy.

## Prioritized Action List

1. Fix local npm execution: use `npm.cmd` or set `RemoteSigned`.
2. Install enterprise CA and configure npm `cafile`.
3. Migrate to pnpm and commit `pnpm-lock.yaml`.
4. Remove nested `node_modules` after lockfile is committed.
5. Run `npm.cmd run repo:validate` and resolve critical/high findings.
6. Patch root `tsconfig.json` references.
7. Patch service `tsconfig.json` files with `composite=true`.
8. Normalize dependency versions and add package manager overrides.
9. Add Turborepo task graph.
10. Replace CI `npm install`/`npm ci` with frozen pnpm installs.
11. Run one-command build.
12. Run one-command typecheck.
13. Run one-command tests.
14. Run deploy validation.
15. Re-enable complete E2E suite after build graph is stable.
