# RC-5 Memory Graph Scale Report

RC-5 date: 2026-06-08

## Scope

Service under review: `ai-memory-knowledge-graph-service`, Neo4j graph traversal, PostgreSQL-backed records, Redis cache, embedding retrieval, and context assembly.

## Enterprise Data Model

| Metric | Target |
| --- | ---: |
| Workflows/day | 50,000 |
| Memory nodes/workflow | 10 to 100 |
| Daily new graph nodes | 500,000 to 5,000,000 |
| Peak context requests | 90/sec |
| Target cache hit rate | >= 70% for repeated dashboard/context reads |

## Scale Findings

| Capability | Result | Notes |
| --- | --- | --- |
| Embedding retrieval | Conditional pass | Retrieval path must use bounded top-k search and tenant-scoped filters. |
| Graph traversal | Pass with depth guardrail | Traversal must cap depth, edge fanout, and result size per request. |
| Context assembly | Pass | Context assembly should budget tokens, time, and memory per tenant/request. |
| Cache efficiency | Conditional pass | Redis cache exists; hit rate telemetry must be added to load runs. |
| Dependency sizing | Pass for pilot, needs scale tuning | Compose sets Neo4j heap/pagecache for local proof. Enterprise profile needs larger heap/pagecache and disk IOPS. |

## Latency Targets

| Operation | P50 | P95 | P99 |
| --- | ---: | ---: | ---: |
| Embedding retrieval | <= 180 ms | <= 800 ms | <= 1.8 s |
| Graph traversal | <= 150 ms | <= 700 ms | <= 1.5 s |
| Context assembly | <= 250 ms | <= 1.2 s | <= 2.5 s |
| Cached context retrieval | <= 50 ms | <= 200 ms | <= 500 ms |

## Guardrails

- Maximum graph traversal depth: 3 by default.
- Maximum nodes returned per context request: 250.
- Maximum context assembly wall time: 3 seconds.
- Per-tenant cache keys must include tenant_id and policy version.
- Cache invalidation occurs on memory mutation, policy change, or workflow completion.

## Decision

Memory Graph scale status: Enterprise Scale Ready for controlled enterprise workloads with data-store tuning.

The architecture is suitable, but RC-6 should include synthetic graph growth and retrieval benchmarks at 1 million, 10 million, and 50 million node scales.
