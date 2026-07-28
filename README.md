# Enterprise AI Workflow Copilot

Enterprise AI Workflow Copilot is an enterprise orchestration platform for AI-enabled workflows, knowledge retrieval, project management, and operational intelligence.

## Repository layout

- `backend/` — bounded domain services, orchestrator, and shared middleware.
- `frontend/` — Next.js enterprise console and shared UI libraries.
- `infra/` — Docker Compose, Azure deployment artifacts, IaC, and CI pipeline templates.
- `infra/helm` — multi-service Helm charts for AKS deployments, observability, and environment configuration.
- `infra/iac` — Terraform templates for Azure AKS, ACR, Key Vault, and Log Analytics.
- `orchestration/` — workflow definitions, templates, and agent graphs.
- `docs/` — architecture, API contracts, deployment guidance, and diagramming resources.
- `tests/` — smoke checks, integration, e2e, and performance test suites.

## New documentation

- `CONTRIBUTING.md` — repository contribution guide and quality expectations.
- `SYSTEM_DESIGN.md` — architecture overview, service boundaries, and data flow.
- `SECURITY.md` — threat model, authentication, secrets, and hardening guidance.
- `API_REFERENCE.md` — complete API reference for gateway endpoints.

## Quick start

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.example .env
```

3. Run the smoke test:

```bash
npm test
```

4. Start the local Docker Compose stack:

```bash
docker compose -f infra/docker/docker-compose.yml up --build
```

5. Open the enterprise console or call the API gateway at `http://localhost:8080`.

## Development commands

- `npm run lint` — run TypeScript checks across workspaces.
- `npm test` — run the smoke test plus workspace package tests.
- `npm run build` — build shared packages and workspace packages.
- `npm run dev:api` — start the API gateway locally.
- `npm run dev:auth` — start the auth service locally.
- `npm run dev:users` — start the user service locally.
- `npm run dev:console` — start the frontend console locally.

## Production audit focus

This repository is structured for production readiness with:

- shared backend utilities in `backend/shared`
- tenant-aware API gateway routing
- service-level security middleware and health checks
- Docker Compose local integration topology
- initial API contract and architecture documentation

## Recommended next steps

- Add central seed scripts and example demo data.
- Increase service test coverage to 80%+.
- Add e2e validation for the local Docker Compose stack.
- Harden Docker images and optimize container build stages.
- Verify all service startup and API contract behavior end to end.

## References

- `CONTRIBUTING.md`
- `SYSTEM_DESIGN.md`
- `SECURITY.md`
- `API_REFERENCE.md`
- `docs/api/api-contracts.md`
- `docs/development/backend-services.md`
- `docs/diagramming/excalidraw-mcp-diagram-agent.md`
