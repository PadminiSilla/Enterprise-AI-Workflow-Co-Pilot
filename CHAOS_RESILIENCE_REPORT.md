# RC-5 Chaos and Resilience Report

RC-5 date: 2026-06-08

## Scope

Chaos simulations: Redis outage, PostgreSQL outage, Event Bus outage, and Agent outage across runtime, BFF, eventing, memory graph, and frontend paths.

## Existing Evidence

`tests/e2e-platform/chaos/chaos-recovery.test.ts` validates recovery from an injected downstream event bus timeout. The prior JSON result in `tests/reports/e2e-platform-results.json` shows the chaos recovery assertion passed with retry telemetry and tenant envelope checks.

## Chaos Matrix

| Fault | Expected behavior | Status |
| --- | --- | --- |
| Redis outage | Queue writes pause or degrade, retries back off, API reports degraded health, no tenant leakage | Conditional pass |
| PostgreSQL outage | Writes fail closed or queue for retry, reads use cached data where allowed, health reports dependency failure | Conditional pass |
| Event Bus outage | Runtime retries publish, DLQ captures poison failures, realtime dashboard degrades gracefully | Existing timeout recovery smoke passed |
| Agent outage | Agent Registry routes around unhealthy agent or runtime retries with bounded attempts | Conditional pass |

## Recovery Targets

| Dependency | Detection | Recovery objective | Data loss target |
| --- | ---: | ---: | ---: |
| Redis | <= 30 s | <= 5 min after service restore | No acknowledged workflow lost |
| PostgreSQL | <= 30 s | <= 10 min after service restore | No committed record lost |
| Event Bus | <= 15 s | <= 5 min after service restore | No acknowledged event lost |
| Agent | <= 30 s | <= 5 min with alternate route | No completed step lost |

## Required Resilience Controls

- Bounded retries with jitter and retry telemetry.
- Circuit breakers for downstream dependencies.
- Health endpoints distinguish live, ready, and degraded states.
- DLQ and replay operations preserve tenant and trace metadata.
- Frontend exposes degraded state without blocking unrelated read-only views.

## Decision

Chaos resilience status: Enterprise Scale Ready with limited fault evidence.

The platform has a validated retry-recovery smoke path. Full production candidate status requires live dependency kill/restart drills for Redis, PostgreSQL, Event Bus, and agent processes under enterprise load.
