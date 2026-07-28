# RC-2 Final Report

Generated: 2026-06-02

## Executive Summary

RC-2 is not a Production Promotion Candidate yet. The Docker Compose build graph was remediated from npm/package-lock based builds to pnpm workspace builds, and compose syntax now validates with the expanded runtime surface. Live deployment proof could not be completed because Docker builds from this workspace repeatedly hung after Docker Desktop was started.

Current RC-2 score: 72/100

Decision band: NO-GO for production promotion. The score remains below the required 90 because Docker Compose, live service health, Golden Path against deployed services, integration validation against live services, preview deployment, and Kubernetes deployment are not proven.

## Completed Remediation

| Area | Status | Evidence |
| --- | --- | --- |
| Dockerfile package manager alignment | PASS | Backend service Dockerfiles now use pnpm workspace filters instead of npm install/npm ci. |
| Node/pnpm alignment | PASS | Service images moved to `node:22-alpine` to satisfy `pnpm@11.5.0`. |
| Root Docker context hygiene | PASS | Added `.dockerignore` for `node_modules`, build outputs, logs, test reports, and VCS metadata. |
| Compose syntax | PASS | `docker compose -f infra/docker/docker-compose.yml config` completed successfully. |
| Compose runtime surface | PASS | Added runtime engine, event bus, memory graph, agent registry, authorization, collaboration, BFF, and enterprise console services. |
| API Gateway image build | BLOCKED | Docker build attempts hung after remediation; no image produced. |
| Full stack startup | BLOCKED | Cannot prove until images build. |
| Live health matrix | BLOCKED | Cannot query live services until stack starts. |
| Integration suite against live services | BLOCKED | Cannot run against unavailable live stack. |
| Golden Path against live services | BLOCKED | Cannot run against unavailable API Gateway. |
| Preview deployment | BLOCKED | Depends on image build/push and deployment target. |
| Kubernetes deployment | BLOCKED | Depends on image build/push and cluster access. |

## Deployment Evidence

Commands executed:

| Command | Result |
| --- | --- |
| `docker compose -f infra\docker\docker-compose.yml config` | PASS |
| `docker pull node:22-alpine` | PASS |
| `docker run --rm node:22-alpine node -v` | PASS, returned `v22.22.3` |
| `docker build -f backend\workspace-service.Dockerfile --build-arg PACKAGE_NAME=@eaiwc/api-gateway --build-arg SERVICE_DIR=api-gateway -t eaiwc-api-gateway:rc2-proof .` | First failed on Corepack TLS verification, then on Node 20/pnpm 11 mismatch, then hung after Node 22 remediation |
| `corepack pnpm --filter @enterprise-copilot/shared --if-present run build; corepack pnpm --filter @eaiwc/api-gateway --if-present run build` | PASS locally; host reported Node `v24.16.0`, outside repo engine range |

## Service Health Matrix

| Service | Expected endpoint | RC-2 proof status |
| --- | --- | --- |
| Redis | `redis://localhost:6379` | Not proven live |
| PostgreSQL | `localhost:5432` | Not proven live |
| Neo4j | `http://localhost:7474` / `bolt://localhost:7687` | Not proven live |
| API Gateway | `http://localhost:8080/health` | Not proven live |
| Enterprise Console | `http://localhost:3000` | Not proven live |
| Workflow Runtime Engine | `http://localhost:8095/health` | Not proven live |
| Universal Event Bus | `http://localhost:8096/health` | Not proven live |
| AI Memory Knowledge Graph | `http://localhost:8097/health` | Not proven live |
| Autonomous Planning Optimization Engine | `http://localhost:8098/health` | Not proven live |
| Orchestration BFF | `http://localhost:8099/health` | Not proven live |
| Auth Service | `http://localhost:8101/health` | Not proven live |
| Tenant Service | `http://localhost:8102` | Not proven live |
| Workflow Service | `http://localhost:8103/health` | Not proven live |
| Orchestration Engine | `http://localhost:8104/health` | Not proven live |
| RAG Service | `http://localhost:8105` | Not proven live |
| Project Service | `http://localhost:8106/health` | Not proven live |
| Integration Service | `http://localhost:8110` | Not proven live |
| User Service | `http://localhost:8111/health` | Not proven live |
| Authorization Service | `http://localhost:8113/health` | Not proven live |
| Realtime Collaboration Service | `http://localhost:8114/health` | Not proven live |

## Integration Report

The integration suite was not executed against live services because the Docker image build and compose startup gates are not proven. This is a release blocker, not a test waiver.

Required next run:

```powershell
docker compose -f infra\docker\docker-compose.yml build
docker compose -f infra\docker\docker-compose.yml up -d
corepack pnpm run test:integration
corepack pnpm run test:e2e:platform
corepack pnpm run demo:golden-path:verify
```

## Promotion Readiness

RC-2 cannot be promoted until the following evidence is attached:

| Gate | Required state |
| --- | --- |
| Docker Compose stack | All services started and healthy |
| API Gateway | `localhost:8080/health` returns healthy |
| Enterprise Console | `localhost:3000` returns HTTP success |
| Integration suite | Passing against live services |
| Golden Path | Passing against live deployment |
| Preview deployment | Successful deployment and smoke evidence |
| Kubernetes deployment | Helm install/upgrade plus rollout health evidence |
| Release score | `>= 90` |
