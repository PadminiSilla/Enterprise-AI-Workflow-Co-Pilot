# Service Health Matrix

This matrix describes the expected readiness endpoints, startup dependencies, and static validation status for each service.

| Service | Port | Health endpoint | Dependencies | Static status |
|---|---|---|---|---|
| postgres | 5432 | `pg_isready -U copilot` | none | configured
| redis | 6379 | `redis-cli ping` | none | configured
| auth-service | 8101 | `/health` | postgres | healthcheck added
| user-service | 8111 | `/health` | postgres | healthcheck added
| workflow-service | 8103 | `/health` | none | unverified live
| project-service | 8106 | `/health` | postgres | healthcheck added
| orchestration-engine | 8104 | `/health` | redis | healthcheck added
| orchestrator-agent | 8120 | `/health` | redis | health endpoint added
| analytics-service | 8109 | `/health` | redis, orchestration-engine, project-service, rag-service, workflow-service | dependency wiring tightened
| integration-service | 8110 | `/health` | postgres | unverified live
| diagram-service | 8112 | `/health` | postgres, redis | healthcheck added
| api-gateway | 8080 | `/health` | all backend services | unverified live
| research-agent | n/a | n/a | redis | queue-ready by config
| planning-agent | n/a | n/a | redis | queue-ready by config
| summarizer-agent | n/a | n/a | redis | queue-ready by config
| execution-agent | n/a | n/a | redis | queue-ready by config

> Note: worker agents do not expose HTTP health by default; their readiness is inferred from queue activity and Redis connectivity.
