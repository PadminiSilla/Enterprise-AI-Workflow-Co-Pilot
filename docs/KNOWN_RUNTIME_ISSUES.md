# Known Runtime Issues

1. Local tooling required
- `npm`, `npx`, and `docker` are required to build, generate Prisma client, and run services. These steps were not executed in this environment.

2. Prisma generate not executed
- The Prisma client must be generated using `npx prisma generate --schema=backend/shared/prisma/schema.prisma` before running services.

3. Service dependency ordering
- Docker Compose brings up services but the orchestrator and agents expect Postgres and Redis to be ready. Use healthchecks or wait-for scripts.

4. Monitoring/OTLP
- OTLP exporter requires a collector URL in `OTEL_EXPORTER_OTLP_ENDPOINT`.

5. Secrets
- `OPENAI_API_KEY` and `INTERNAL_SERVICE_SECRET` must be set for full execution.

