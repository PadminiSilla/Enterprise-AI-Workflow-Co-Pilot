# RC-2 Service Health Matrix

Generated: 2026-06-03

## Summary

Full deployed-stack health is not proven in this run because `docker compose build` did not complete. Functional health was proven for the frontend and for the runtime/golden-path harness.

## Frontend

| Service | URL | Status | Evidence |
| --- | --- | --- | --- |
| Enterprise Console | `http://localhost:3000` | PASS | Six required routes returned 200 with no browser console/page errors. See `verification-results/frontend/route-validation.json`. |

## Functional Harness

| Capability | Status | Evidence |
| --- | --- | --- |
| API health | PASS | `docs/reports/runtime-validation.json` |
| Golden Path execution | PASS | 13 steps completed in runtime validation harness |
| Copilot summary | PASS | Copilot summary present |
| Marketplace operation | PASS | Listing `tpl-governed-incident-response` present |
| Workspace operation | PASS | 3 workspace projects present |
| Memory retrieval/write evidence | PASS | 3 memory records present |

## Compose Stack

| Component | Status | Evidence |
| --- | --- | --- |
| Compose config | PASS | `docs/reports/deployment-verification-suite.json` |
| Full compose build | BLOCKED | `compose-build.log` shows long-running `pnpm install` layers with registry latency/retries; command timed out after ~20 minutes |
| Full compose up | BLOCKED | Build did not complete; infra-only compose attempt stalled during container creation while Docker/BuildKit was saturated |
| Redis | NOT PROVEN LIVE | Compose deployment blocked |
| PostgreSQL | NOT PROVEN LIVE | Compose deployment blocked |
| Neo4j | NOT PROVEN LIVE | Compose deployment blocked |
| Event Bus | NOT PROVEN LIVE | Compose deployment blocked |
| Runtime Engine | NOT PROVEN LIVE | Compose deployment blocked |
| Agent Registry | NOT PROVEN LIVE | Compose deployment blocked |
| Memory Graph | NOT PROVEN LIVE | Compose deployment blocked |
| Collaboration | NOT PROVEN LIVE | Compose deployment blocked |
| Authorization | NOT PROVEN LIVE | Compose deployment blocked |
| BFF | NOT PROVEN LIVE | Compose deployment blocked |
| API Gateway | NOT PROVEN LIVE | Compose deployment blocked |

## Kubernetes

| Check | Status | Evidence |
| --- | --- | --- |
| Helm dependency build | PASS | enterprise-copilot and observability charts |
| Helm lint | PASS | enterprise-copilot and observability charts |
| Helm template | PASS | enterprise-copilot and observability charts |
| Cluster context | BLOCKED | `kubectl config current-context` failed: current-context is not set |
| Helm install | NOT RUN | No active Kubernetes context |
| Namespace health checks | NOT RUN | No active Kubernetes context |

