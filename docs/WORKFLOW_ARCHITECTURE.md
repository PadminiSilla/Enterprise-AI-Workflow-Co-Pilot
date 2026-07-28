# Workflow Architecture

```mermaid
sequenceDiagram
  participant Client
  participant API as API Gateway
  participant Orch as Orchestrator
  participant Queue as BullMQ
  participant Agent as Research Agent
  participant Redis as Redis

  Client->>API: POST /api/v1/workflows/execute
  API->>Orch: enqueue workflow job
  Orch->>Queue: add execute job
  Queue->>Agent: worker processes job
  Agent->>Redis: persist memory
  Agent->>Orch: publish events
  Orch->>API: stream events to client

```
