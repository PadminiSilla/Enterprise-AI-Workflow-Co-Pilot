# Workflow Runtime Engine

Production-grade runtime service for executing compiled workflow definitions and coordinating AI agents dynamically.

## Capabilities

- Executes sequential workflows, parallel branches, loops, conditions, delays, webhooks, triggers, approvals, and human review waits.
- Maintains resumable workflow state with PostgreSQL persistence.
- Emits lifecycle events through PostgreSQL event history and Redis pub/sub.
- Provides WebSocket live event streaming at `/execution/:id/events/ws`.
- Coordinates AI agents locally or through BullMQ jobs.
- Handles retries, timeouts, cancellation, rollback metadata, and recovery-ready checkpoints.
- Exposes OpenAPI docs, metrics, health probes, rate limiting, structured logging, and OpenTelemetry spans.
- Designed for future Temporal, LangGraph, Kubernetes Jobs, distributed execution, multi-region orchestration, and realtime collaboration.

## API

- `POST /execute`
- `POST /resume/:executionId`
- `POST /cancel/:executionId`
- `GET /execution/:id`
- `GET /execution/:id/events`
- `GET /execution/:id/events/ws`
- `GET /health`
- `GET /ready`
- `GET /metrics`
- `GET /docs`

## Execute Request

```json
{
  "workflow": {
    "workflowId": "wf_customer_triage",
    "name": "Customer triage",
    "version": "1.0.0",
    "steps": [],
    "execution": {
      "entrypoints": ["trigger"],
      "ordering": ["trigger"]
    }
  },
  "input": {},
  "tenantId": "tenant_1",
  "ownerId": "user_1",
  "mode": "inline"
}
```

Use `"mode": "queued"` to enqueue execution through BullMQ.

## Environment

Copy `.env.example` and set:

- `PORT`
- `DATABASE_URL`
- `REDIS_URL`
- `WORKFLOW_EXECUTION_QUEUE`
- `AGENT_INVOCATION_QUEUE`
- `CORS_ORIGINS`
- `RATE_LIMIT_MAX`
- `RATE_LIMIT_WINDOW_MS`
- `LOG_LEVEL`

## Development

```bash
npm --workspace workflow-runtime-engine install
npm --workspace workflow-runtime-engine run dev
npm --workspace workflow-runtime-engine test
npm --workspace workflow-runtime-engine run build
```
