# Authorization Service

Production-grade RBAC and authorization service for the Enterprise AI Workflow Platform.

## Purpose

This service centralizes authorization decisions for workflows, executions, events, agents, diagrams, projects, integrations, tenants, analytics, and runtime traces. It is designed for tenant isolation, secure orchestration governance, event visibility filtering, scoped API tokens, service-to-service checks, and future OPA/policy-as-code integrations.

## Stack

- Node.js 20, TypeScript, Fastify
- PostgreSQL persistence via `pg`
- Redis caching for permissions and policies
- JWT integration with `auth-service`
- Scoped API tokens for service-to-service authorization
- OpenTelemetry spans, Prometheus metrics, OpenAPI docs, structured Pino logging

## APIs

- `POST /roles`
- `GET /roles`
- `POST /permissions`
- `GET /permissions`
- `POST /assign-role`
- `POST /authorize`
- `POST /policies`
- `GET /policies`
- `POST /api-tokens`

Versioned aliases are available under `/api/v1/authorization/*`.

## Architecture

```text
src/
  audit/AuditTrailService.ts
  authorization/
    AuthorizationEngine.ts
    EventVisibilityFilter.ts
    PermissionResolver.ts
    ResourceOwnershipManager.ts
    RoleHierarchyResolver.ts
    TenantBoundaryGuard.ts
  controllers/AuthorizationController.ts
  middleware/auth.ts
  middleware/authorize.ts
  plugins/
  policies/PolicyEvaluator.ts
  repositories/
  routes/
  schemas/
  tokens/ApiTokenManager.ts
  types/
```

## Decision Model

The `AuthorizationEngine` evaluates requests in this order:

1. Tenant boundary guard rejects cross-tenant subject/resource mismatches.
2. Resource ownership is hydrated from PostgreSQL when known.
3. Permissions are resolved from JWT claims, direct role assignment, inherited roles, and resource-scoped assignments.
4. Policies are evaluated by priority. Explicit `deny` wins immediately. Matching `allow` grants access.
5. Permission fallback grants if a resolved permission matches `resource:action`.
6. Every decision is written to `authz_audit_trails`.

## Policy Conditions

Policies support:

- Role-based subjects: `role:Admin`
- Attribute checks: `{ "attributes": { "subject.attributes.department": "ops" } }`
- Owner-only access: `{ "ownerOnly": true }`
- Time windows: `{ "timeWindow": { "start": "09:00", "end": "18:00" } }`
- Scoped workflow access: `{ "workflowIds": ["workflow-1"] }`
- Agent execution controls: `{ "agentIds": ["agent-1"] }`

## Local Development

```bash
npm install
npm run db:migrate
npm run dev
```

Default URL: `http://localhost:8110`

Docs: `http://localhost:8110/docs`

Health probes:

- `GET /health`
- `GET /ready`
- `GET /metrics`

## Environment

Copy `.env.example` to `.env`.

Important production settings:

```env
DATABASE_URL=postgresql://copilot:copilot@postgres:5432/copilot
REDIS_URL=redis://redis:6379
JWT_SECRET=replace-with-auth-service-jwt-secret
JWT_ISSUER=enterprise-ai-workflow-copilot
JWT_AUDIENCE=enterprise-ai-workflow-copilot-api
```

## Example Authorization Request

```json
{
  "tenantId": "tenant-a",
  "subject": {
    "id": "user-1",
    "type": "user",
    "tenantId": "tenant-a",
    "roles": ["workflow-operator"]
  },
  "resource": {
    "type": "workflows",
    "id": "workflow-1",
    "tenantId": "tenant-a",
    "workflowId": "workflow-1"
  },
  "action": "execute"
}
```

## Integrations

- `auth-service`: JWT issuer and user/tenant claims.
- `workflow-runtime-engine`: execution and replay decisions.
- `universal-event-bus-service`: event visibility filtering.
- `agent-registry-service`: agent execution policies.

The exported middleware in `src/middleware/authorize.ts` can be reused by Fastify services that need inline authorization checks.
