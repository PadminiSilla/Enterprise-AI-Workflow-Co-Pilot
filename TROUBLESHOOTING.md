# Troubleshooting Guide — Common runtime issues

1) Missing Node or npm
- Symptom: `node` or `npm` not found errors when running `npm install` or `npm test`.
- Fix: Install Node 20+ from https://nodejs.org or use a Node version manager (nvm-windows, nvm). Verify with `node --version` and `npm --version`.

2) Docker not installed or not running
- Symptom: `docker: command not found` or `Cannot connect to the Docker daemon` when running `docker compose`.
- Fix: Install Docker Desktop (Windows/Mac) or Docker Engine + Compose plugin. Ensure Docker daemon is running and you have permissions.

3) Prisma errors (client not found)
- Symptom: `Cannot find PrismaClient` or `prisma generate`/`migrate` failures.
- Fix: Run `npx prisma generate` in each service that includes a `prisma/schema.prisma`. Ensure `DATABASE_URL` points to a running Postgres.

4) Database connection refused
- Symptom: Services log `connect ECONNREFUSED` for Postgres or Redis.
- Fix: Make sure Docker Compose started `postgres` and `redis` containers. Check ports and the `DATABASE_URL` environment variables in service configs.

5) Port collisions
- Symptom: `bind EADDRINUSE` when starting a service.
- Fix: Stop conflicting service or change port in `infra/docker/docker-compose.yml` or local `.env`.

6) OpenAI / external API failures
- Symptom: 401/403 from LLM calls.
- Fix: Set `OPENAI_API_KEY` or other provider env vars before starting services.

7) API Gateway routing errors
- Symptom: 502 responses from gateway or `service_unavailable` errors.
- Fix: Verify service URL env vars in `infra/docker/docker-compose.yml` and that dependant services are healthy.

8) Tests failing due to environment
- Symptom: Unit/integration tests expect DB or cache.
- Fix: Use `NODE_ENV=test` and start the minimal services required, or mock external dependencies in tests.

Logs
- Use `docker compose -f infra/docker/docker-compose.yml logs -f <service>` to follow logs for a service.

If an issue persists, capture service logs and the `docker compose ps` output and open an issue with the logs attached.
