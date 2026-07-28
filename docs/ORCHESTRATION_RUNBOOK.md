# Orchestration Runbook

This runbook describes how to run the orchestration platform locally and in CI.

Local quickstart

1. Ensure Docker and Node.js are installed.
2. From repository root, install dependencies and generate Prisma client:

```bash
npm install
# generate prisma client (run in a machine with npx available)
npx prisma generate --schema=backend/shared/prisma/schema.prisma
```

3. Start services via Docker Compose:

```bash
docker compose -f infra/docker/docker-compose.yml up --build
```

4. Execute a workflow:

```bash
curl -X POST http://localhost:8120/api/v1/workflows/execute -H 'Content-Type: application/json' -d '{"workflowId":"research-basic","input":{"prompt":"Find info about XYZ"}}'
```

Notes
- Prisma generation and DB migrations require a running Postgres instance.
- OTLP traces are enabled by setting `OTEL_EXPORTER_OTLP_ENDPOINT`.
