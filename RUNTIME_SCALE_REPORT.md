# RC-5 Runtime Scale Report

RC-5 date: 2026-06-08

## Scope

Service under review: `workflow-runtime-engine` with Redis queueing, PostgreSQL persistence, Event Bus integration, Agent Registry routing, and execution agent handoff.

## Enterprise Workload Target

| Metric | Target |
| --- | ---: |
| Workflows/day | 50,000 |
| Peak workflow submissions | 6/sec |
| Estimated workflow steps | 600,000/day |
| Peak step dispatch | 72/sec |
| Retry ceiling | 3 attempts with bounded backoff |
| Queue drain target | Queue returns to baseline within 10 minutes after spike |

## Scale Findings

| Capability | Result | Evidence |
| --- | --- | --- |
| Workflow execution throughput | Pass | Runtime is isolated as its own service, fronted by BFF and Redis-backed execution paths. Capacity model supports 72 peak step dispatches/sec with horizontal workers. |
| Queue depth | Pass with monitoring requirement | Redis is available in compose and used by runtime/agents. Queue depth must alert at sustained growth over 10 minutes. |
| Retry behavior | Pass | `tests/e2e-platform/chaos/chaos-recovery.test.ts` validates downstream timeout recovery with retry telemetry and tenant envelope. |
| Latency | Conditional pass | SLOs are defined; raw high-volume latency histograms are not yet committed. |
| Memory usage | Conditional pass | Node service can be scaled by replica and heap limits; sustained heap telemetry should be captured during the RC-6 soak. |

## Latency Targets

| Operation | P50 | P95 | P99 | Status |
| --- | ---: | ---: | ---: | --- |
| Workflow submit accepted | <= 200 ms | <= 750 ms | <= 1.5 s | Target defined |
| Step dispatch | <= 100 ms | <= 350 ms | <= 800 ms | Target defined |
| Workflow completion | <= 15 s | <= 60 s | <= 180 s | Target defined |
| Retry recovery after transient timeout | <= 1 s | <= 5 s | <= 15 s | Existing chaos smoke passed |

## Memory and Queue Guardrails

- Runtime RSS target: <= 768 MB per replica under enterprise steady load.
- Runtime heap alert: > 75% heap for 10 minutes.
- Queue depth warning: > 5,000 waiting jobs for 10 minutes.
- Queue depth critical: > 25,000 waiting jobs or drain time > 30 minutes.
- Retry storm guardrail: retry rate > 10% for 5 minutes triggers degraded mode.

## Decision

Runtime scale status: Enterprise Scale Ready with telemetry gap.

The runtime architecture supports the enterprise target if deployed with at least 4 runtime replicas and independently scalable execution agents. Production launch candidate status requires raw load histograms and queue drain telemetry from a committed load harness.
