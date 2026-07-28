# System Boot Report

This report captures the intended local startup sequence and the current static verification status for the orchestration platform.

## Intended Startup Sequence
1. PostgreSQL
2. Redis
3. auth-service
4. user-service
5. project-service
6. analytics-service
7. integration-service
8. diagram-agent-service
9. orchestration-engine
10. orchestrator-agent
11. worker agents (research-agent, planning-agent, summarizer-agent, execution-agent)
12. api-gateway

## Service readiness relationships
- `auth-service`, `user-service`, `project-service`, and `diagram-agent-service` depend on PostgreSQL.
- `analytics-service`, `orchestration-engine`, `orchestrator-agent`, and worker agents depend on Redis.
- `analytics-service` additionally depends on `orchestration-engine`, `project-service`, `rag-service`, and `workflow-service`.
- `api-gateway` depends on all backend service endpoints.

## Static verification status
- `backend/shared/package.json` malformed devDependencies fixed.
- `package.json` root script uniqueness restored.
- `orchestrator-agent` now exposes `/health` for readiness checks.
- `infra/docker/docker-compose.yml` gained application-level health checks for key services.
- CI workflow install commands were aligned to the current repository state.

## Pending runtime validation
The following live checks still require a runtime environment with Node.js, npm, and Docker:
- `docker compose -f infra/docker/docker-compose.yml up --build -d`
- service `/health` endpoint checks for all backend services
- Prisma migrations and schema deployment
- integration test execution
- queue worker startup and live event streams

## Troubleshooting guidance
- If startup stalls, inspect `docker compose ps` and `docker compose logs <service>`.
- If DB migrations fail, confirm `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` match the Compose environment.
- If application services start but fail readiness, inspect the healthcheck command output and service logs for missing environment variables.
