# Contributing to Enterprise AI Workflow Copilot

Thank you for contributing to Enterprise AI Workflow Copilot. This guide explains how to set up the repository, follow standards, and submit changes for review.

## Getting started

1. Clone the repository and install dependencies:

```bash
git clone <repo-url>
cd "Enterprise AI Workflow Copilot"
npm install
```

2. Copy environment variables from `.env.example`:

```bash
cp .env.example .env
```

3. Run the local service scaffold when needed:

```bash
docker compose -f infra/docker/docker-compose.yml up --build
```

4. Run workspace-level commands:

```bash
npm run lint
npm test
npm run build
```

## Development workflow

- Branch from `main` using a descriptive name, for example: `feature/diagram-service`, `fix/api-gateway-routing`, `docs/security-updates`.
- Keep commits small and focused.
- Update documentation whenever behavior changes, especially API contracts and architecture diagrams.
- Run tests locally before opening a pull request.

## Coding standards

- Use TypeScript for backend and frontend code.
- Prefer `zod` schema validation for request payloads and environment config.
- Keep services decoupled using the API gateway contract.
- Use shared backend utilities in `backend/shared` for logging, security middleware, validation, and server startup.
- Avoid duplicated code across service boundaries.
- Frontend components should be reusable and follow the existing `ui` library patterns.

## Testing and quality

- `npm test` runs the smoke check and workspace test suites.
- Use `npm run lint` to validate TypeScript across packages.
- When adding new services, also add unit and integration tests in that service.
- Maintain a minimum coverage goal of 80% for service-critical logic.

## API and documentation

- Update `API_REFERENCE.md` for public API changes.
- Update `docs/api/api-contracts.md` for contract-level changes.
- Use `SYSTEM_DESIGN.md` for architecture changes and service interactions.
- Keep security assumptions in `SECURITY.md` aligned with implementation.

## Pull request guidance

- Describe the purpose of the change clearly.
- Reference related issues or architecture documents.
- Include test results for unit, integration, and smoke validation.
- Ensure CI passes for all changed packages.
- Add example data or seed scripts if new APIs require it.

## Review checklist

- [ ] Code is clean and follows repository conventions.
- [ ] New features include tests and docs.
- [ ] No duplicate logic was introduced.
- [ ] Docker and local compose startup behaviors were validated.
- [ ] API contracts are updated in `API_REFERENCE.md`.
