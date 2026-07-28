# API Contracts

This document will capture the initial API design for the platform.

## Primary APIs
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/password-reset/request`
- `POST /api/v1/auth/password-reset/confirm`
- `POST /api/v1/auth/email-verification/request`
- `POST /api/v1/auth/email-verification/confirm`
- `POST /api/v1/auth/api-keys`
- `GET /api/v1/users/me`
- `GET /api/v1/users`
- `POST /api/v1/users`
- `PATCH /api/v1/users/{userId}`
- `DELETE /api/v1/users/{userId}`
- `GET /api/v1/tenants/{tenantId}`
- `GET /api/v1/projects`
- `POST /api/v1/projects`
- `GET /api/v1/projects/{projectId}`
- `PUT /api/v1/projects/{projectId}`
- `DELETE /api/v1/projects/{projectId}`
- `POST /api/v1/projects/{projectId}/tasks`
- `PATCH /api/v1/projects/{projectId}/tasks/{taskId}`
- `DELETE /api/v1/projects/{projectId}/tasks/{taskId}`
- `POST /api/v1/workflows/{workflowId}/trigger`
- `POST /api/v1/agents/{agentId}/invoke`
- `POST /api/v1/agents/{agentId}/stream`
- `POST /api/v1/workflows/execute`
- `GET /api/v1/agent-runs`
- `GET /api/v1/agent-memory/{workflowRunId}`
- `POST /api/v1/rag/query`
- `POST /api/v1/email/analyze`
- `POST /api/v1/meetings/transcripts`
- `POST /api/v1/meetings/ingest`
- `GET /api/v1/analytics/dashboards`
- `GET /api/v1/analytics/kpis`
- `GET /api/v1/integrations/connectors`
- `POST /api/v1/integrations/oauth/tokens`
- `POST /api/v1/integrations/webhooks/{provider}`

## Required Headers

All tenant-scoped APIs require:

- `authorization: Bearer <token>`
- `x-tenant-id: <tenant id>`

Integration callers may use `x-api-key` instead of `authorization` when the key was created by `POST /api/v1/auth/api-keys`.

## Initial Contract Details

### `POST /api/v1/auth/login`

Authenticates a user with email and password. Passwords are stored using bcrypt hashes. The response includes a short-lived JWT access token and a refresh token.

### Auth Lifecycle

- `POST /api/v1/auth/register` creates a user, hashes the password, assigns roles, and issues an email verification token.
- `POST /api/v1/auth/refresh` rotates a refresh token and issues a new access token.
- `POST /api/v1/auth/password-reset/request` creates a one-hour password reset token.
- `POST /api/v1/auth/password-reset/confirm` hashes the new password, marks the reset token used, and revokes active refresh tokens.
- `POST /api/v1/auth/email-verification/request` creates a verification token.
- `POST /api/v1/auth/email-verification/confirm` marks the account verified.
- `POST /api/v1/auth/api-keys` creates a hashed API key for integration callers.

### User APIs

User profile APIs are backed by PostgreSQL through `user-service` and protected with JWT RBAC plus an internal service secret between the gateway and service.

### `GET /api/v1/tenants/{tenantId}`

Returns tenant metadata, feature flags, compliance settings, and subscription tier.

### `GET /api/v1/projects`

Returns tenant-scoped projects, health, status, and milestones.

### Project CRUD and Tasks

Project APIs are backed by PostgreSQL through Prisma ORM. Project status and health are recalculated when tasks are created, updated, or deleted.

Supported project statuses: `planning`, `active`, `blocked`, `completed`, `archived`.

Supported task statuses: `todo`, `in_progress`, `blocked`, `done`.

### `POST /api/v1/workflows/{workflowId}/trigger`

Starts a workflow run for the active tenant. Risky actions move the run to `pending_approval`.

### `POST /api/v1/agents/{agentId}/invoke`

Queues an agent task through the orchestration engine. The request must include goal, context, and allowed tool scopes.

Supported agents:

- `orchestrator-agent`
- `research-agent`
- `summarizer-agent`
- `planning-agent`
- `execution-agent`

Pass `enqueue: true` to submit the agent task to the BullMQ queue. Omit it for direct execution.

### `POST /api/v1/agents/{agentId}/stream`

Streams agent execution events as Server-Sent Events with `started`, `token`, `done`, and `error` event types.

### `POST /api/v1/workflows/execute`

Executes a workflow definition using the multi-agent workspace runtime. Workflow examples live in `orchestration/workflows`.

### `GET /api/v1/agent-runs`

Returns agent execution logs. Optional query: `workflowRunId`.

### `GET /api/v1/agent-memory/{workflowRunId}`

Returns workflow memory, including facts, decisions, and artifacts accumulated during agent handoffs.

### `POST /api/v1/rag/query`

Retrieves tenant-scoped context and returns grounded answer metadata.

### `POST /api/v1/email/analyze`

Analyzes an email body or subject and returns a summary, sentiment, confidence, and recommended workflow actions.

The service uses the OpenAI client when `OPENAI_API_KEY` is configured and falls back to deterministic local summarization for local development. IMAP and Gmail connector abstractions are available through `provider` and `messageId`.

### `POST /api/v1/meetings/ingest`

Ingests meeting metadata and transcript text, then returns a meeting summary and extracted action items.

`POST /api/v1/meetings/transcripts` is the canonical transcript upload endpoint. `POST /api/v1/meetings/ingest` remains as a backward-compatible alias.

### `GET /api/v1/analytics/dashboards`

Returns dashboard definitions and metrics for the active tenant.

The analytics service caches dashboard payloads in Redis and exposes calculated KPI values at `GET /api/v1/analytics/kpis`.

### `GET /api/v1/integrations/connectors`

Returns configured and pending connectors for the active tenant.

The integration service includes Slack, Notion, and GitHub connector adapters, OAuth token storage, and a webhook endpoint per provider.

## Local Demo Flow

After starting the Docker Compose stack, get a demo token:

```bash
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "content-type: application/json" \
  -d '{"email":"builder@example.com","password":"ChangeMe12345!","tenantId":"tenant-demo","roles":["workflow_owner"],"name":"Builder"}'

curl -X POST http://localhost:8080/api/v1/auth/login \
  -H "content-type: application/json" \
  -d '{"email":"builder@example.com","password":"ChangeMe12345!"}'
```

Use the returned `accessToken` with tenant-scoped calls:

```bash
ACCESS_TOKEN="<accessToken from login response>"
```

```bash
curl -X POST http://localhost:8080/api/v1/workflows/customer-brief/trigger \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"goal":"Create a quarterly account brief"}'
```

Invoke an agent:

```bash
curl -X POST http://localhost:8080/api/v1/agents/planning-agent/invoke \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"goal":"Plan a contract risk scan workflow"}'
```

Stream an agent response:

```bash
curl -N -X POST http://localhost:8080/api/v1/agents/orchestrator-agent/stream \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"goal":"Research the account context and create a project plan"}'
```

Query tenant-scoped knowledge:

```bash
curl -X POST http://localhost:8080/api/v1/rag/query \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"query":"Which actions require approval?"}'
```

Fetch projects and analytics:

```bash
curl http://localhost:8080/api/v1/projects \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo"

curl http://localhost:8080/api/v1/analytics/dashboards \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo"
```

Create a project and task:

```bash
curl -X POST http://localhost:8080/api/v1/projects \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"name":"Customer risk automation","description":"Automate customer risk review workflows"}'

curl -X POST http://localhost:8080/api/v1/projects/{projectId}/tasks \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"title":"Review contract risk","priority":"high","status":"in_progress"}'
```

Analyze email and meeting content:

```bash
curl -X POST http://localhost:8080/api/v1/email/analyze \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"subject":"Contract approval needed","body":"Please review the contract risk and approve next steps."}'

curl -X POST http://localhost:8080/api/v1/meetings/ingest \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"title":"Customer kickoff","transcript":"Alex will follow up with pricing. Priya should schedule the risk review."}'
```

Store connector tokens and receive webhooks:

```bash
curl -X POST http://localhost:8080/api/v1/integrations/oauth/tokens \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"provider":"github","accessToken":"local-demo-token"}'

curl -X POST http://localhost:8080/api/v1/integrations/webhooks/github \
  -H "authorization: Bearer $ACCESS_TOKEN" \
  -H "x-tenant-id: tenant-demo" \
  -H "content-type: application/json" \
  -d '{"type":"pull_request.opened","payload":{"repository":"demo"}}'
```

## Service OpenAPI Docs

Each TypeScript service exposes:

- `GET /openapi.json`
- `GET /docs`
