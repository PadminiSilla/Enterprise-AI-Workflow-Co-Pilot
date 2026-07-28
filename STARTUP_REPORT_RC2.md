# RC-2 Startup Report

Generated: 2026-06-03

## Frontend Startup

- Started Next.js 15.5.18 with Node 22 using `scripts/start-frontend-dev.ps1`.
- Next reported `Ready in 4.5s`.
- Required routes validated with Playwright screenshots and console capture.
- Production build passed after clearing stale generated `.next` cache.

## Docker / Compose Startup

- Docker Desktop was initially not running; launching Docker Desktop restored daemon access.
- `docker compose -f infra/docker/docker-compose.yml config --quiet` passed.
- Full `docker compose build` was attempted and captured to `compose-build.log`.
- Build did not complete within the 20 minute command window. Latest logs show many service image layers blocked in `pnpm install` with slow registry fetches and retries.
- Docker/BuildKit became saturated after the long build, and subsequent lightweight Docker commands timed out.

## Kubernetes Startup

- Helm and kubectl binaries are installed.
- Helm dependency build, lint, and template checks passed for both platform and observability charts.
- Kubernetes startup/install was not attempted because kubectl has no active context.

## Startup Decision

Frontend startup is recovered. Full live platform startup is not proven in this environment.

