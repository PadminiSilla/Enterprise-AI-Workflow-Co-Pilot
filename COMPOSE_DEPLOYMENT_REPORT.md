# Compose Deployment Report

Date: 2026-06-03
Status: BLOCKED

## Summary

Compose syntax is valid and targeted service image builds now pass with the recovered Dockerfile flow. A complete stack deployment was not proven because the full multi-service Compose build failed inside Docker Desktop BuildKit before all service images could be produced.

## Validation Matrix

| Component | Status | Evidence |
| --- | --- | --- |
| Redis | PASS | Existing `enterprise-copilot-dev-redis-1` is healthy on port 6379 |
| PostgreSQL | PASS | Existing `enterprise-copilot-dev-postgres-1` is healthy on port 5432 |
| Neo4j | NOT RUN | Full Compose stack did not start |
| Workflow Runtime Engine | PASS | Proof image built and container `/health` returned HTTP 200 |
| Universal Event Bus | PASS | Single-service Compose image build completed |
| Agent Registry | NOT RUN | Pending full Compose build/deploy |
| Memory Graph | NOT RUN | Pending full Compose build/deploy |
| Orchestration BFF | NOT RUN | Pending full Compose build/deploy |
| API Gateway | NOT RUN in this sprint | Prior proof exists; full Compose deployment pending |
| Enterprise Console | NOT RUN | Dockerfile updated, but container deployment pending full Compose |

## Commands Executed

- `docker compose -f infra/docker/docker-compose.yml config --quiet` - PASS
- `docker build -f backend/workspace-service.Dockerfile --build-arg PACKAGE_NAME=workflow-runtime-engine --build-arg SERVICE_DIR=workflow-runtime-engine -t rc2-runtime-engine-proof .` - PASS
- `docker run ... rc2-runtime-engine-proof` with PostgreSQL/Redis host endpoints - PASS
- `docker compose --parallel 1 -f infra/docker/docker-compose.yml build` - FAIL: BuildKit bake gRPC failure
- `docker compose -f infra/docker/docker-compose.yml build universal-event-bus-service` - PASS

## Blocker

The complete Compose deployment proof remains blocked by Docker Desktop BuildKit bake instability:

`target tenant-service: failed to solve: frontend grpc server closed unexpectedly`

This is not a feature gap, but it prevents honest certification of the complete live stack on this workstation.
