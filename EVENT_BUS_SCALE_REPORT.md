# RC-5 Event Bus Scale Report

RC-5 date: 2026-06-08

## Scope

Service under review: `universal-event-bus-service`, event replay paths, websocket/SSE fanout consumers, DLQ behavior, Redis and PostgreSQL dependencies.

## Enterprise Event Model

| Metric | Target |
| --- | ---: |
| Workflows/day | 50,000 |
| Events/workflow | 8 to 20 |
| Daily events | 400,000 to 1,000,000 |
| Peak publish throughput | 120 events/sec |
| Peak replay throughput | 500 events/sec paged |
| Peak websocket subscribers | 1,000 active users |

## Stress Findings

| Capability | Result | Notes |
| --- | --- | --- |
| Publish throughput | Pass by capacity model | 120 events/sec is modest for Redis/PostgreSQL-backed service when batched persistence and bounded payloads are enforced. |
| Replay throughput | Pass with index requirement | Replay must use tenant, stream, and timestamp indexes to avoid table scans. |
| Websocket fanout | Pass with horizontal scaling | Fanout should be routed through BFF/collaboration service with Redis pub/sub or equivalent shared state. |
| DLQ behavior | Conditional pass | DLQ policy must preserve tenant_id, trace_id, original event id, retry count, and failure reason. |
| Tenant isolation | Pass | RC-4A validated tenant context across Event Bus critical paths. |

## Latency Targets

| Operation | P50 | P95 | P99 |
| --- | ---: | ---: | ---: |
| Publish accepted | <= 40 ms | <= 150 ms | <= 400 ms |
| Persisted event visible to replay | <= 100 ms | <= 500 ms | <= 1.0 s |
| Replay page | <= 150 ms | <= 700 ms | <= 1.5 s |
| Websocket fanout delivery | <= 100 ms | <= 500 ms | <= 1.0 s |
| DLQ enqueue | <= 80 ms | <= 300 ms | <= 750 ms |

## DLQ Requirements

- Poison events move to DLQ after bounded retry attempts.
- DLQ events remain tenant scoped and replayable only by authorized tenant operators.
- DLQ depth and age are dashboarded.
- DLQ growth triggers warning at 100 events and critical at 1,000 events or oldest age > 30 minutes.

## Decision

Event Bus scale status: Enterprise Scale Ready with DLQ observability requirement.

The current service topology is appropriate for enterprise load. Production launch candidate status requires high-volume publish/replay telemetry and explicit DLQ replay tests under load.
