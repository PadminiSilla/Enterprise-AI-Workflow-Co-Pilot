# RUNBOOK — Runtime startup and verification

This RUNBOOK describes how to bring the full platform up locally for development and CI verification.

Prerequisites
- Docker Engine (Desktop) or Docker Engine + Docker Compose CLI
- Node.js 20+ and npm
- PostgreSQL and Redis are provided by Docker Compose
- `npx prisma` available via workspace package installs
- A committed `package-lock.json` is recommended for repeatable CI execution

1) Install dependencies

```bash
# from repo root
npm install
# optionally create a lockfile if one is missing
npm install --package-lock-only
# (optional) install workspace tools quickly
npm run bootstrap
```

> Note: this repository currently does not include a committed `package-lock.json`, so `npm install` is the reliable local step until the lockfile is generated and committed.

2) Generate Prisma client and run migrations for services that use Prisma

```bash
# shared Prisma client
npx prisma generate --schema=backend/shared/prisma/schema.prisma

cd backend/auth-service
npx prisma generate
npx prisma migrate deploy

cd ../user-service
npx prisma generate
npx prisma migrate deploy

cd ../project-service
npx prisma generate
npx prisma migrate deploy

cd ../diagram-agent-service
npx prisma generate
npx prisma migrate deploy
```

3) Start local stack with Docker Compose

```bash
docker compose -f infra/docker/docker-compose.yml up --build -d
```

4) Verify service readiness
- API gateway: http://localhost:8080/health
- Auth service: http://localhost:8101/health
- User service: http://localhost:8111/health
- Workflow service: http://localhost:8103/health
- Orchestration engine: http://localhost:8104/health
- Orchestrator agent: http://localhost:8120/health
- Diagram service: http://localhost:8112/health
- Analytics service: http://localhost:8109/health

5) Run integration validation

```bash
npm run test:integration
```

6) Tear down the stack

```bash
docker compose -f infra/docker/docker-compose.yml down -v
```

Notes
- The Docker Compose file now includes application-level healthchecks for key backend services.
- Use `docker compose ps` to inspect health status when startup stalls.
- If you plan to run CI with exact reproducibility, commit `package-lock.json` and switch CI to `npm ci`.
