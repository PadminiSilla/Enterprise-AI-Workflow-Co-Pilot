# Local Development Setup

This guide describes how to run the Enterprise AI Workflow Copilot platform locally in a development environment.

## Prerequisites
- Node.js 20+
- npm or yarn
- Docker Desktop
- Git

## Setup
1. Clone the repository.
2. From the repository root, install dependencies:
   ```bash
   npm install
   ```
3. Start services locally:
   ```bash
   docker compose -f infra/docker/docker-compose.yml up --build
   ```
4. Run the frontend app:
   ```bash
   npm --workspace enterprise-console run dev
   ```

## Environment variables
Set local secrets in a `.env.local` file or export variables in your shell. Example values are in `infra/docker/docker-compose.yml`.

## Development workflow
- Backend services are built from their Dockerfiles.
- Frontend code is served from `frontend/apps/enterprise-console`.
- Use `npm run lint` and `npm test` from the repository root.

## Observability in local dev
- Use service logs emitted by Docker Compose.
- Optional: attach a local Prometheus or Grafana instance using the Helm chart templates in `infra/helm/observability`.
