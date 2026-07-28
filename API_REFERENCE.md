# API Reference

This document describes the primary platform APIs exposed by the API gateway.

## Shared headers

- `authorization: Bearer <token>` - required for tenant-scoped APIs.
- `x-tenant-id: <tenant id>` - required for tenant-scoped calls.
- `x-api-key: <api-key>` - alternative authentication for integration callers.
- `content-type: application/json`

## Auth

### `POST /api/v1/auth/register`

Request body:

```json
{
  "email": "user@example.com",
  "password": "SecureP@ssw0rd",
  "name": "User Name",
  "tenantId": "tenant-demo",
  "roles": ["workflow_owner"]
}
```

Response:

```json
{
  "userId": "...",
  "accessToken": "...",
  "refreshToken": "..."
}
```

### `POST /api/v1/auth/login`

Request body:

```json
{
  "email": "user@example.com",
  "password": "SecureP@ssw0rd"
}
```

Response:

```json
{
  "accessToken": "...",
  "refreshToken": "..."
}
```

### `POST /api/v1/auth/refresh`

Request body:

```json
{
  "refreshToken": "..."
}
```

Response:

```json
{
  "accessToken": "...",
  "refreshToken": "..."
}
```

### `POST /api/v1/auth/logout`

Request body:

```json
{
  "refreshToken": "..."
}
```

## Users

### `GET /api/v1/users/me`

- Returns the current user profile.
- Requires `authorization` and `x-tenant-id`.

### `GET /api/v1/users`

- Returns user list for the current tenant.

### `POST /api/v1/users`

Request body:

```json
{
  "email": "new.user@example.com",
  "name": "New User",
  "roles": ["workflow_owner"],
  "tenantId": "tenant-demo"
}
```

### `PATCH /api/v1/users/{userId}`

Request body may include profile changes and role updates.

### `DELETE /api/v1/users/{userId}`

- Removes the specified user.

## Tenants

### `GET /api/v1/tenants/{tenantId}`

- Returns tenant metadata and membership configuration.

## Projects

### `GET /api/v1/projects`

- Returns tenant-scoped project list.

### `POST /api/v1/projects`

Request body:

```json
{
  "name": "Customer onboarding automation",
  "description": "Automate new customer intake workflows"
}
```

### `GET /api/v1/projects/{projectId}`

- Returns full project details and status.

### `PUT /api/v1/projects/{projectId}`

- Updates the project metadata.

### `DELETE /api/v1/projects/{projectId}`

- Deletes the project.

### `POST /api/v1/projects/{projectId}/tasks`

Request body:

```json
{
  "title": "Review contract",
  "description": "Review the customer contract for risk",
  "priority": "high",
  "status": "todo"
}
```

### `PATCH /api/v1/projects/{projectId}/tasks/{taskId}`

- Updates task status, priority, or assignment.

### `DELETE /api/v1/projects/{projectId}/tasks/{taskId}`

- Deletes the task.

## Workflows and agents

### `POST /api/v1/workflows/{workflowId}/trigger`

Request body:

```json
{
  "goal": "Launch the contract review workflow",
  "input": {"customer":"Acme"}
}
```

### `POST /api/v1/agents/{agentId}/invoke`

Request body:

```json
{
  "goal": "Analyze the meeting notes and recommend next steps",
  "context": {"tenantId":"tenant-demo"},
  "enqueue": true
}
```

### `POST /api/v1/agents/{agentId}/stream`

- Streams events using Server-Sent Events.
- Useful for real-time progress and agent output.

### `POST /api/v1/workflows/execute`

- Executes a workflow definition in the orchestration engine.

### `GET /api/v1/agent-runs`

- Returns workflow and agent execution logs.
- Optional query: `?workflowRunId={id}`.

### `GET /api/v1/agent-memory/{workflowRunId}`

- Returns contextual memory and artifacts for a workflow run.

## RAG

### `POST /api/v1/rag/query`

Request body:

```json
{
  "query": "What are the open action items for the Acme account?"
}
```

- Returns grounded context and answer metadata.

## Email intelligence

### `POST /api/v1/email/analyze`

Request body:

```json
{
  "subject": "Contract approval needed",
  "body": "Please review the contract and confirm if it can be signed this week."
}
```

- Returns sentiment, summary, and recommended actions.

## Meeting intelligence

### `POST /api/v1/meetings/transcripts`

Request body:

```json
{
  "title": "Customer kickoff",
  "transcript": "Alex: We need to review the contract terms by Friday..."
}
```

### `POST /api/v1/meetings/ingest`

- Ingests meeting text and returns action items.

## Analytics

### `GET /api/v1/analytics/dashboards`

- Returns available dashboard definitions and metrics.

### `GET /api/v1/analytics/kpis`

- Returns tenant KPI values.

## Integrations

### `GET /api/v1/integrations/connectors`

- Returns configured connectors and connector metadata.

### `POST /api/v1/integrations/oauth/tokens`

- Exchanges an OAuth code for connector tokens.

### `POST /api/v1/integrations/webhooks/{provider}`

- Receives external webhook payloads for provider events.

## Diagram generation

### `POST /api/v1/diagrams`

Request body:

```json
{
  "prompt": "Generate an editable system architecture diagram for the customer onboarding workflow.",
  "title": "Customer onboarding system map",
  "diagramType": "architecture"
}
```

### `GET /api/v1/diagrams`

- Lists saved diagrams.

### `POST /api/v1/diagrams/convert-mermaid`

Request body:

```json
{
  "mermaid": "graph LR; A-->B; B-->C;"
}
```

- Converts Mermaid syntax into an Excalidraw-compatible scene.

### `GET /api/v1/projects/{projectId}/diagrams`

- Returns diagrams scoped to a project.

### `POST /api/v1/projects/{projectId}/diagrams`

- Creates a project-specific system map.
