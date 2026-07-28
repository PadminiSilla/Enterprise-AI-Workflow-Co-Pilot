# Agent Registry Service

Production-grade registry for dynamic AI agent discovery, health monitoring, capability routing, and orchestration metadata.

## Capabilities

- Agent registration and lifecycle management.
- Dynamic capability discovery.
- Heartbeats and health monitoring with TTL-based offline detection.
- Capability, tenant, version, health, cost, and region-aware routing.
- Weighted load balancing, failover candidates, and fallback capability matching.
- PostgreSQL persistence, Redis pub/sub, BullMQ lifecycle queue.
- OpenAPI docs, Prometheus metrics, health probes, structured logging, rate limiting, and OpenTelemetry hooks.
- Future-ready for Kubernetes service discovery, distributed agents, remote/serverless execution, model marketplaces, and multi-region orchestration.

## Supported Agent Kinds

- `diagram-agent`
- `research-agent`
- `summarizer-agent`
- `planning-agent`
- `meeting-agent`
- `email-agent`
- `workflow-agent`
- `analytics-agent`

## API

- `POST /register`
- `POST /heartbeat`
- `POST /resolve-agent`
- `GET /agents`
- `GET /agents/:id?tenantId=...`
- `GET /capabilities`
- `POST /deregister`
- `GET /health`
- `GET /ready`
- `GET /metrics`
- `GET /docs`

## Example Registration

```json
{
  "agentId": "research-agent-us-1",
  "name": "Research Agent US",
  "kind": "research-agent",
  "version": "1.0.0",
  "capabilities": ["research.search", "research.summarize"],
  "tenantId": "global",
  "region": "us-east",
  "costProfile": {
    "unit": "request",
    "estimatedCost": 0.02,
    "currency": "USD"
  },
  "performanceMetrics": {
    "successRate": 0.99,
    "averageLatencyMs": 900,
    "p95LatencyMs": 1500,
    "currentLoad": 0,
    "maxConcurrency": 25,
    "weight": 1
  }
}
```

## Environment

Copy `.env.example` and configure:

- `PORT`
- `DATABASE_URL`
- `REDIS_URL`
- `AGENT_REGISTRY_QUEUE`
- `HEARTBEAT_TTL_MS`
- `RATE_LIMIT_MAX`
- `RATE_LIMIT_WINDOW_MS`
- `CORS_ORIGINS`
- `LOG_LEVEL`

## Development

```bash
npm --workspace agent-registry-service install
npm --workspace agent-registry-service run dev
npm --workspace agent-registry-service test
npm --workspace agent-registry-service run build
```
