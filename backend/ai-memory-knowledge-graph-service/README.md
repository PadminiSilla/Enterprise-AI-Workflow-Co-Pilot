# AI Memory and Knowledge Graph Service

Production-grade AI memory and knowledge graph platform for the Enterprise AI Workflow Platform.

## Purpose

Provides persistent organizational memory, workflow memory, execution learning, semantic retrieval, optimization intelligence, conversation memory, episodic memory, long-term memory, and agent memory.

## Stack

- Node.js 20, TypeScript, Fastify
- PostgreSQL for durable memory records, embeddings, insights, and audit logs
- Neo4j for organizational knowledge graph persistence
- Vector repository abstraction backed by PostgreSQL arrays by default
- Redis for hot cache/readiness and future retrieval caches
- OpenTelemetry hooks, Prometheus metrics, OpenAPI docs, structured logging, health probes

## APIs

- `POST /memory/store`
- `POST /memory/search`
- `POST /memory/summarize`
- `GET /memory/:id?tenantId=...`
- `GET /graph/relationships?tenantId=...&memoryId=...`
- `POST /graph/connect`

## Architecture

```text
src/
  controllers/
  memory/
    MemoryManager.ts
    EpisodicMemoryStore.ts
    ContextAssembler.ts
  graph/
    KnowledgeGraphManager.ts
    RelationshipResolver.ts
  embeddings/EmbeddingPipeline.ts
  retrieval/
    SemanticRetriever.ts
    SimilarityEngine.ts
  optimization/OptimizationEngine.ts
  summarization/MemorySummarizer.ts
  repositories/
  schemas/
  types/
  plugins/
```

## Core Components

- `MemoryManager`: orchestrates storage, embedding, graph upsert, relationship inference, audit, retrieval, summarization.
- `EmbeddingPipeline`: deterministic local embedding provider for offline/test use; ready for external embedding providers.
- `SemanticRetriever`: similarity search with tenant, workflow, execution, agent, type, and tag filters.
- `KnowledgeGraphManager`: Neo4j persistence plus PostgreSQL relationship ledger.
- `SimilarityEngine`: cosine similarity scoring.
- `OptimizationEngine`: detects repeated failure patterns and emits recommendations.
- `EpisodicMemoryStore`: records execution episodes from runtime integrations.
- `ContextAssembler`: prepares model-ready context windows.
- `MemorySummarizer`: produces memory summaries and themes.
- `RelationshipResolver`: infers relationships such as shared context and same workflow.

## Memory Types

- workflow
- execution
- user
- organizational
- agent
- collaboration
- conversation
- episodic
- long_term

## Local Development

```bash
npm install
npm run db:migrate
npm run dev
```

Default URL: `http://localhost:8130`

Docs: `http://localhost:8130/docs`

Health probes:

- `GET /health`
- `GET /ready`
- `GET /metrics`

## Environment

Copy `.env.example` to `.env`.

```env
DATABASE_URL=postgresql://copilot:copilot@postgres:5432/copilot
REDIS_URL=redis://redis:6379
NEO4J_URI=bolt://neo4j:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=change-me
EMBEDDING_PROVIDER=local-hash
VECTOR_INDEX_PROVIDER=postgres
```

## Integrations

- `workflow-runtime-engine`: execution history and failure episodes.
- `universal-event-bus-service`: event-derived organizational memory.
- `realtime-collaboration-service`: collaboration room memory and comments.
- Observability platform: runtime trace and incident memories.
- `agent-registry-service`: agent memory, capability learning, and optimization loops.

## Future Readiness

The repository and embedding abstractions are designed for external vector databases, managed embedding models, autonomous planning, self-healing workflows, memory distillation, multi-agent reasoning, reinforcement learning, and enterprise knowledge systems.
