# Workflow Compiler Service

Production-grade Fastify service that converts visual diagram graph structures into executable workflow definitions.

## Capabilities

- Parses `{ nodes, edges }` diagram graphs.
- Resolves dependencies and produces deterministic execution ordering.
- Validates DAG rules, node constraints, dangling edges, duplicate ids, and cycles.
- Serializes executable workflow JSON with retry policies, timeouts, rollback, metadata, and observability hooks.
- Supports `agent`, `condition`, `trigger`, `webhook`, `ai-task`, `human-review`, `approval`, `delay`, `loop`, and `parallel`.
- Exposes OpenAPI docs at `/docs`, Prometheus metrics at `/metrics`, health and readiness probes.
- Uses BullMQ and Redis for optional compile event enqueueing.
- Keeps engine metadata future-ready for LangGraph, Temporal, Kubernetes jobs, multi-agent execution, and versioning.

## API

### `POST /compile`

Compiles a graph and stores the executable workflow in memory.

```json
{
  "workflowId": "wf_customer_triage",
  "name": "Customer triage",
  "nodes": [
    { "id": "trigger", "type": "trigger", "label": "New ticket" },
    { "id": "classify", "type": "ai-task", "label": "Classify" }
  ],
  "edges": [{ "source": "trigger", "target": "classify" }],
  "options": { "enqueue": false, "tags": ["support"] }
}
```

### `POST /validate`

Returns validation issues without compiling or storing the workflow.

### `GET /workflow/:id`

Returns a previously compiled workflow.

## Development

```bash
npm --workspace workflow-compiler-service install
npm --workspace workflow-compiler-service run dev
npm --workspace workflow-compiler-service test
npm --workspace workflow-compiler-service run build
```

## Environment

- `PORT`: defaults to `8094`
- `HOST`: defaults to `0.0.0.0`
- `REDIS_URL`: defaults to `redis://localhost:6379`
- `WORKFLOW_QUEUE_NAME`: defaults to `workflow-compilation`
- `RATE_LIMIT_MAX`: defaults to `120`
- `RATE_LIMIT_WINDOW_MS`: defaults to `60000`
- `CORS_ORIGINS`: defaults to `*`
