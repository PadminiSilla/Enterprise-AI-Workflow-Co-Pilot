# RC-5 BFF and API Gateway Scale Report

RC-5 date: 2026-06-08

## Scope

Services under review: `api-gateway`, `orchestration-bff-service`, `authorization-service`, `realtime-collaboration-service`, and downstream runtime/event/memory services.

## Enterprise Traffic Target

| Metric | Target |
| --- | ---: |
| Peak API traffic | 500 requests/sec |
| Steady API traffic | 150 requests/sec |
| Peak websocket sessions | 1,000 |
| Authz checks/sec | 300 |
| Error rate | < 1.0% |

## Findings

| Capability | Result | Notes |
| --- | --- | --- |
| Requests/sec | Pass by capacity model | Gateway and BFF are independently deployable services and can scale horizontally. |
| Websocket sessions | Pass with sticky/session strategy | Collaboration and BFF require shared Redis state or sticky routing for large fanout. |
| Latency | Conditional pass | SLOs are defined; full high-volume histograms are pending. |
| Error rate | Pass target | Enterprise target requires < 1% errors excluding intentional chaos windows. |
| Auth/RBAC overhead | Pass | RC-4A validated RBAC and tenant isolation; RC-5 requires measuring authz latency under load. |

## Latency Targets

| Operation | P50 | P95 | P99 |
| --- | ---: | ---: | ---: |
| API health/read | <= 60 ms | <= 200 ms | <= 500 ms |
| BFF dashboard aggregate | <= 120 ms | <= 450 ms | <= 900 ms |
| Workflow submit through BFF | <= 200 ms | <= 750 ms | <= 1.5 s |
| Authz decision | <= 30 ms | <= 100 ms | <= 250 ms |
| Websocket connect | <= 150 ms | <= 500 ms | <= 1.0 s |

## Gateway Guardrails

- Enforce per-tenant and per-user rate limits.
- Use bounded downstream timeouts and circuit breakers.
- Propagate `tenant_id`, `trace_id`, and auth context to all downstream requests.
- Prefer connection pooling for service-to-service calls.
- Publish error budget burn by tenant and route.

## Decision

BFF/API scale status: Enterprise Scale Ready with load-harness gap.

The service decomposition can support enterprise traffic with horizontal replicas. Production launch candidate status requires route-level request histograms and websocket soak evidence.
