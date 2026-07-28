# Startup Commands

## Core local recovery commands

- Install workspace dependencies:
  - `corepack pnpm install`

- Start local platform preview (frontend + local gateway):
  - `corepack pnpm run platform:start`

- Start local platform preview without Docker infrastructure:
  - `corepack pnpm run platform:start -- --skip-infra`

- Validate localhost startup:
  - `corepack pnpm run platform:validate-startup`

- Run the automated recovery helper:
  - `powershell -ExecutionPolicy Bypass -File scripts/recover-localhost.ps1`

## Docker infrastructure

- Start Docker compose infrastructure:
  - `docker compose -f infra/docker/docker-compose.dev.yml up -d`

- Stop Docker compose infrastructure:
  - `docker compose -f infra/docker/docker-compose.dev.yml down`

- Required environment variable for Docker compose:
  - `POSTGRES_PASSWORD` (for example `postgres`)

## Frontend and gateway

- Start the frontend app:
  - `corepack pnpm --filter enterprise-console run dev`

- Start the API gateway in development:
  - `corepack pnpm --filter @eaiwc/api-gateway run dev`

- Frontend runtime environment variables:
  - `NEXT_PUBLIC_API_GATEWAY_URL=http://localhost:8080`
  - `NEXT_PUBLIC_WS_URL=ws://localhost:8080/ws`
  - `PORT=3000`
  - `HOST=0.0.0.0`

## Backend service commands

- Orchestration BFF service:
  - `corepack pnpm --filter orchestration-bff-service run dev`

- Workflow runtime engine:
  - `corepack pnpm --filter workflow-runtime-engine run dev`

- Workflow compiler service:
  - `corepack pnpm --filter workflow-compiler-service run dev`

- Universal event bus service:
  - `corepack pnpm --filter universal-event-bus-service run dev`

- AI memory knowledge graph service:
  - `corepack pnpm --filter ai-memory-knowledge-graph-service run dev`

- Auth service:
  - `corepack pnpm --filter auth-service run dev`

- Realtime collaboration service:
  - `corepack pnpm --filter realtime-collaboration-service run dev`

- User service:
  - `corepack pnpm --filter user-service run dev`

- Integration service:
  - `corepack pnpm --filter integration-service run dev`

## Recommended validation

- Confirm the frontend is reachable:
  - `curl http://localhost:3000`

- Confirm the gateway health check is reachable:
  - `curl http://localhost:8080/health`

- Use the built-in validation script after startup:
  - `corepack pnpm run platform:validate-startup`
