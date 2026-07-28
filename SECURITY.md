# Security Guide

This document describes the security model and hardening recommendations for Enterprise AI Workflow Copilot.

## Authentication and authorization

- Auth is handled by `backend/auth-service`.
- Users authenticate with email/password and receive JWT access tokens.
- Refresh tokens are rotated through the auth service.
- API keys are issued through `POST /api/v1/auth/api-keys` for service-to-service or partner access.
- The API gateway validates all requests and forwards them to backend services.

## Tenant isolation

- All tenant-scoped requests require `x-tenant-id`.
- The API gateway enforces tenant membership before forwarding requests.
- Backend services should trust the gateway's tenant context and apply additional tenant checks when necessary.

## Internal service security

- Services use `INTERNAL_SERVICE_SECRET` for internal request authentication.
- The `backend/shared` security middleware enforces the internal secret on non-public routes.
- Do not expose `x-internal-service-secret` to external clients.

## Input validation and sanitization

- Payloads and environment variables are validated using `zod` schemas.
- The shared middleware sanitizes request bodies, query params, and route params.
- Routes should reject unexpected or malformed inputs with standard HTTP status codes.

## Network and deployment hardening

- Local deployment uses Docker Compose, but production should isolate services inside a private network or VNet.
- The only public-facing service should be the API gateway or an authenticated frontend.
- Use HTTPS/TLS for all external traffic.
- Store secrets in Azure Key Vault or equivalent secure secret store.

## Data protection

- PostgreSQL should be configured with encryption at rest for production.
- Redis should run in a private cluster with authentication.
- Do not commit secrets to Git.
- Use environment variables for all runtime secrets and keys.

## Logging and monitoring

- Services log with structured JSON via Pino.
- Use health checks (`/health`) for liveness probes and readiness checks.
- Monitor authentication failures, rate limiting, and unexpected errors.
- Trace agent orchestration flows and LLM usage for auditability.

## Docker security

- Use minimal base images such as `node:20-alpine` where possible.
- Avoid running processes as root in containers where feasible.
- Limit exposed ports to only what is needed for service-to-service communication and debugging.
- Keep container images small by installing only runtime dependencies.

## API security recommendations

- Require `authorization: Bearer <token>` for tenant-scoped APIs.
- Allow `x-api-key` only for integration callers and internal tooling.
- Enforce `CORS_ORIGINS` for browser-based clients.
- Use rate limiting to protect from abuse.

## Incident response and audit

- Audit user lifecycle events, auth events, and API key usage.
- Record tenant membership changes and service access events.
- Rotate keys and secrets periodically.
- Revoke refresh tokens and API keys immediately after a compromise.
