# RC-5 Load Test Plan

RC-5 date: 2026-06-08

## Objective

Prove the Enterprise AI Workflow Copilot can operate under realistic enterprise workloads across workflow execution, eventing, memory graph retrieval, BFF/API traffic, realtime collaboration, and frontend command surfaces.

## Workload Profiles

| Profile | Users | Workflows/day | Avg workflows/sec | Peak workflows/sec | Peak concurrent active users | Primary purpose |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Small Tenant | 50 | 100 | 0.001 | 0.05 | 10 | Baseline correctness and smoke load |
| Medium Tenant | 500 | 5,000 | 0.058 | 0.75 | 100 | Pilot scale and queue behavior |
| Enterprise Tenant | 5,000 | 50,000 | 0.579 | 6.0 | 1,000 | Enterprise scale certification |

Peak assumptions use concentrated business-hour traffic, bursty workflow submission, and realtime dashboard fanout.

## Transaction Mix

| Flow | Share | Services exercised |
| --- | ---: | --- |
| Submit workflow | 25% | API Gateway, BFF, Workflow Runtime, Event Bus, PostgreSQL, Redis |
| Execute workflow step | 30% | Runtime, Agent Registry, execution agents, Redis queue |
| Retrieve context | 15% | Memory Graph, Neo4j, PostgreSQL, Redis cache |
| Dashboard/API read | 20% | Frontend, BFF, Analytics, Runtime, Event Bus |
| Realtime update | 10% | BFF, Collaboration service, Event Bus websocket/SSE paths |

## Test Architecture

- Driver: k6, Artillery, or equivalent HTTP/websocket load runner.
- Environment: production-like Docker Compose or Kubernetes stack with PostgreSQL 16, Redis 7, Neo4j 5, API Gateway, BFF, Runtime, Event Bus, Memory Graph, Agent Registry, Collaboration, and Console.
- Data shape: 3 tenants, 50 projects/tenant, 1,000 to 500,000 workflow records, 10 to 100 memory graph nodes per workflow, and tenant-scoped auth tokens.
- Instrumentation: latency histograms, request counters, queue depth, retry count, DLQ depth, heap RSS, CPU, database connections, Redis memory, websocket sessions, cache hit rate.
- Success window: 30 minute ramp, 2 hour steady load, 15 minute spike, 30 minute recovery.

## SLO Targets

| Component | P50 | P95 | P99 | Error budget |
| --- | ---: | ---: | ---: | ---: |
| BFF/API read | <= 120 ms | <= 450 ms | <= 900 ms | < 1.0% |
| Workflow submit | <= 200 ms | <= 750 ms | <= 1.5 s | < 1.0% |
| Workflow completion | <= 15 s | <= 60 s | <= 180 s | < 2.0% |
| Event publish | <= 40 ms | <= 150 ms | <= 400 ms | < 0.5% |
| Event replay page | <= 150 ms | <= 700 ms | <= 1.5 s | < 1.0% |
| Memory context assembly | <= 250 ms | <= 1.2 s | <= 2.5 s | < 1.5% |
| Websocket update fanout | <= 100 ms | <= 500 ms | <= 1.0 s | < 1.0% |

## Pass Criteria

- Enterprise profile sustains 50,000 workflows/day equivalent with no unbounded queue growth.
- P95 latency meets SLO in each critical service.
- P99 latency remains below degradation thresholds during spike load.
- Retry behavior recovers transient downstream failures without cross-tenant leakage.
- DLQ remains bounded and observable.
- Frontend command center remains usable during realtime updates.

## Evidence Commands

- `corepack pnpm run test:e2e:platform`
- `corepack pnpm run test:chaos`
- `corepack pnpm run test:e2e`
- External load command to be added under `tests/performance` for repeatable k6 or Artillery execution.

## Certification Boundary

RC-5 certifies architecture, capacity model, SLO targets, and available resilience evidence. Full production launch should add a repeatable committed load harness with raw telemetry export before RC-6.
