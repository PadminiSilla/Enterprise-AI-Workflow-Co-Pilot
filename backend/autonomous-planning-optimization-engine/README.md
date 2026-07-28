# Autonomous Planning and Optimization Engine

Production-grade planning service for self-improving Enterprise AI workflows. It creates dynamic execution plans, optimizes agent selection, estimates cost and latency, predicts failure, simulates execution, produces repair plans, and stores optimization intelligence for recommendations and analytics.

## APIs

- `POST /plan` - Create a sync or queued execution plan.
- `POST /optimize` - Optimize a workflow for cost, latency, reliability, and parallelism.
- `POST /simulate` - Run deterministic Monte Carlo-style planning simulations.
- `POST /repair` - Generate self-healing workflow repair actions after failure.
- `GET /recommendations/:workflowId` - List persisted recommendations.
- `GET /analytics/optimization` - Aggregate optimization analytics.
- `GET /health`, `GET /ready`, `GET /metrics`, `GET /docs`.

## Architecture

- `controllers/` Fastify API surface.
- `planning/` dynamic planning orchestration.
- `optimization/` graph-aware workflow optimizer, agent selection, cost, latency, retry tuning, failure prediction.
- `simulation/` execution simulation and bottleneck analysis.
- `repair/` autonomous workflow repair and self-healing coordinator.
- `scoring/` workflow scoring model.
- `recommendations/` recommendation generation and retrieval.
- `repositories/` PostgreSQL, Redis, Neo4j integration boundaries.
- `queues/` BullMQ planning jobs.
- `plugins/` OpenAPI, metrics, security.

## Infrastructure

The service uses PostgreSQL for durable plans/recommendations/simulations/repairs, Redis for cache and BullMQ, Neo4j for dependency graph analysis, OpenTelemetry API spans, Prometheus metrics, structured Pino logging, and Fastify health probes.

## Development

```bash
npm install
npm --workspace autonomous-planning-optimization-engine run dev
```

Copy `.env.example` and set PostgreSQL, Redis, and Neo4j URLs. Run `migrations/0001_autonomous_planning.sql` in the platform database when managing schema outside service startup.

## Request Shape

```json
{
  "workflow": {
    "id": "invoice-workflow",
    "steps": [
      { "id": "ingest", "name": "Ingest invoice", "type": "agent", "agentType": "extractor", "requiredCapabilities": ["ocr"] },
      { "id": "approve", "name": "Approval decision", "type": "decision", "dependencies": ["ingest"] }
    ],
    "constraints": { "maxCost": 2.5, "maxLatencyMs": 30000, "preferParallelism": true }
  },
  "agents": [
    { "id": "agent-1", "name": "OCR Pro", "type": "extractor", "capabilities": ["ocr"], "successRate": 0.98, "averageLatencyMs": 1200, "costPerExecution": 0.08, "currentLoad": 0.3 }
  ],
  "history": []
}
```

## Future Hooks

The `WorkflowPlan.policy` field and RL recommendation emit reward features for future learned orchestration policies. The optimizer is intentionally deterministic so production decisions are explainable while learned models are introduced behind the same interfaces.
