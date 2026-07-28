# Authorization and Tenant Isolation

## Overview
This document describes the platform-wide model for tenant isolation, ownership validation, and RBAC enforcement across backend services.

## Common execution context
Services derive authorization context from standard request headers:

- `x-tenant-id` — tenant scope
- `x-user-id` — authenticated user identifier
- `x-user-roles` — comma-separated roles
- `x-correlation-id` / `x-request-id` — trace/correlation context

The shared helper `contextFromRequest` in `backend/shared/src/auth/authorization.ts` centralizes this extraction.

## Shared authorization helpers
The shared library now provides reusable helpers for:

- `requireTenantInContext(ctx)` — enforce tenant header presence
- `assertRoles(ctx, roles)` — RBAC check against allowed roles
- `assertResourceTenant(resourceTenantId, ctx)` — validate tenant-scoped resources
- `attachAuthToJob(jobData, ctx)` — propagate tenant/user/role metadata to queue jobs
- `assertJobAuth(job)` — validate queue job metadata before processing
- `assertRunOwnership(runId, ctx)` — confirm workflow run ownership and tenant alignment

## Tenant enforcement in services
### Diagram Agent Service
- Lists and fetches diagrams only within `tenantId` scope.
- Creates and updates diagrams with persisted `tenantId`.
- Enforces tenant matching on diagram retrieval, updates, exports, versions, and SSE subscriptions.
- Applies RBAC guards for reads and write operations.

### Analytics Service
- Requires tenant context to access dashboards and KPIs.
- Restricts dashboards to `viewer`, `analyst`, `admin` roles.
- Restricts KPI access to `analyst` and `admin` roles.

### Project Service
- Scopes project CRUD and task operations to tenant-scoped queries.
- Requires tenant context for all project and task endpoints.
- Adds RBAC restrictions for project/task lifecycle operations.
- Verifies optional workflow linkage with `assertRunOwnership` to prevent cross-tenant workflow references.

## Queue and worker authorization
Queue jobs now carry full auth metadata via `attachAuthToJob`.

The shared queue worker constructor in `backend/shared/src/agents/queue.ts` validates job auth on processor startup using `assertJobAuth`.
Invalid or missing tenant/user/correlation context fails the job early and emits an audit event.

## Audit logging
Denied authorization checks now emit audit events such as:

- `diagram.list.denied`
- `diagram.creation.denied`
- `diagram.access.denied`
- `analytics.access.denied`
- `project.list.denied`
- `task.create.denied`
- `queue.job.failed`

Audit events include tenant, user, and error context where available.

## Security best practices
- Always enforce tenant scope before database access.
- Avoid tenant-agnostic resource queries.
- Attach auth metadata to all queue jobs and validate it in workers.
- Use centralized helpers to prevent service drift.
- Keep validation logic in shared libraries to maximize consistency.
