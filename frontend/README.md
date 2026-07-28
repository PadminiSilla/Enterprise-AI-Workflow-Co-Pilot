# Frontend Application

This folder contains the enterprise console, shared UI libraries, and frontend integrations.

## Subsystems
- Enterprise dashboard
- AI project manager
- Workflow builder
- Agent console
- Email and meeting intelligence experiences
- Analytics dashboards

## Running the enterprise-console

Locally with Node (recommended for development):

- Install dependencies: `npm install` in the project root or in `apps/enterprise-console`.
- Start dev server: `npm run dev` (from `apps/enterprise-console`).

Using Docker (frontend-only):

- Build and run: `docker compose -f infra/docker/docker-compose.frontend.yml up --build`
- Ensure `NEXT_PUBLIC_API_GATEWAY_URL` points to a running API gateway.

