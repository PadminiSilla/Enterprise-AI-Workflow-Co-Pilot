# Security And Tenancy Model

## Identity

The platform auth service supports first-party email/password authentication with bcrypt password hashes, short-lived JWT access tokens, refresh token rotation, email verification, password reset tokens, API keys for integrations, and audit logging. Azure AD or another OIDC provider can be added later as a federated identity source.

## Tenant Isolation

Every API request after authentication must include:

- `authorization`: bearer token
- `x-tenant-id`: active tenant context

Services must validate that the authenticated principal is allowed to operate in the requested tenant. Tenant-scoped data stores should partition records by `tenantId`, and infrastructure resources can be isolated further by region, environment, or enterprise tier.

Internal service calls from the API gateway include `x-internal-service-secret`. Downstream TypeScript services reject protected routes when this header is missing or invalid.

## API Security Controls

- Helmet security headers
- Configured CORS allowlist
- Rate limiting at the API gateway and shared service layer
- Zod request validation
- Input sanitization for request bodies, query strings, and route params
- Pino audit/request logging
- Hashed refresh tokens, reset tokens, verification tokens, and API keys

## Initial Roles

| Role | Purpose | Example permissions |
| --- | --- | --- |
| `platform-admin` | Tenant and platform administration | `tenant:*`, `workflow:*`, `analytics:*` |
| `workflow-owner` | Builds and runs workflows | `workflow:read`, `workflow:run`, `agent:invoke` |
| `integration` | Connector and webhook automation | `integrations:*`, `webhook:receive` |
| `viewer` | Reads project and analytics data | `project:read`, `analytics:read` |

## Tenant Record

```json
{
  "id": "tenant-demo",
  "name": "Demo Enterprise",
  "tier": "enterprise",
  "region": "eastus",
  "featureFlags": {
    "rag": true,
    "emailIntelligence": true,
    "meetingIntelligence": true,
    "humanApproval": true
  },
  "compliance": {
    "dataResidency": "us",
    "auditRetentionDays": 365
  }
}
```

## Guardrails

- API gateway rejects tenant-scoped requests without `x-tenant-id`.
- Human approval is required for sensitive workflow actions.
- All agent invocations should emit audit events with `tenantId`, `userId`, `agentId`, and `workflowRunId`.
- RAG retrieval must filter by tenant and data source permissions before context is sent to an LLM.
