# Security Overview

This repository secures orchestration and workflow execution via:

- JWT authentication via `auth-service` validated by the API gateway and services.
- RBAC enforcement: role checks performed at the API gateway and services use role-aware headers.
- Internal service authentication: HMAC-signed internal requests using `INTERNAL_SERVICE_SECRET` (headers: `x-request-id`, `x-request-timestamp`, `x-internal-signature`).
- Replay protection: signed requests include a timestamp and are rejected if older than 2 minutes.
- Audit logging: authentication failures and workflow creation events are persisted to `AuditLog` via Prisma.
- Rate limiting and request sanitization at gateway.

Operational notes:
- Set `INTERNAL_SERVICE_SECRET` in CI and runtime environments; keep it private.
- Ensure `AUTH_SERVICE_URL` is reachable by services for token validation.

