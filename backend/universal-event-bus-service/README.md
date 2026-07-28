# Universal Event Bus Service

Central event streaming, observability, tracing, replay, analytics, and realtime orchestration communication for the Enterprise AI Workflow Platform.

## Capabilities

- Publish and persist platform events.
- Redis Streams transport with ordering via PostgreSQL sequence numbers.
- Realtime WebSocket subscriptions with tenant and event filtering.
- Event replay by correlation id.
- Event search by tenant, type, source, subject, correlation, and time range.
- Event enrichment, correlation IDs, trace context, audit logging, and analytics aggregation.
- Dead-letter queue for stream delivery failures.
- Metrics, OpenAPI docs, health probes, structured logging, rate limiting, and OpenTelemetry hooks.
- Future-ready for Kafka, NATS, event sourcing, AI observability, workflow analytics, realtime collaboration, and distributed tracing.

## API

- `POST /publish`
- `POST /subscribe`
- `GET /events`
- `GET /events/:id`
- `GET /replay/:correlationId`
- `GET /stream/ws`
- `GET /events/aggregate/:tenantId`
- `GET /health`
- `GET /ready`
- `GET /metrics`
- `GET /docs`

## Publish Example

```json
{
  "type": "workflow.started",
  "source": "workflow-runtime-engine",
  "tenantId": "tenant_1",
  "correlationId": "corr_123",
  "subject": "execution_123",
  "priority": "normal",
  "payload": {
    "workflowId": "wf_customer_triage"
  },
  "metadata": {
    "environment": "production"
  }
}
```

## WebSocket Streaming

Connect to:

```text
ws://localhost:8097/stream/ws?tenantId=tenant_1&type=workflow.started
```

The server creates a filtered subscription and streams matching events as JSON.

## Environment

Copy `.env.example` and configure:

- `PORT`
- `DATABASE_URL`
- `REDIS_URL`
- `EVENT_STREAM_KEY`
- `EVENT_DLQ_NAME`
- `EVENT_RETRY_QUEUE`
- `MAX_STREAM_LENGTH`
- `RATE_LIMIT_MAX`
- `RATE_LIMIT_WINDOW_MS`
- `CORS_ORIGINS`
- `LOG_LEVEL`

## Development

```bash
npm --workspace universal-event-bus-service install
npm --workspace universal-event-bus-service run dev
npm --workspace universal-event-bus-service test
npm --workspace universal-event-bus-service run build
```
