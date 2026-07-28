# RC-6 Disaster Recovery Report

RC-6 date: 2026-06-08

## Scope

Disaster recovery validation for node failure, pod failure, database failover, Redis outage, and Event Bus outage.

## Validation Matrix

| Scenario | Expected production behavior | RC-6 result |
| --- | --- | --- |
| Node failure | Pods reschedule, PDB protects quorum, topology spread reduces blast radius | BLOCKED: no cluster |
| Pod failure | Deployment recreates pod, readiness removes failed pod from service | BLOCKED: no cluster |
| Database failover | PostgreSQL reconnects, writes recover, committed data remains intact | BLOCKED: no live HA database |
| Redis outage | Queues degrade safely, retries back off, service health reports degraded state | BLOCKED: no live Redis outage drill |
| Event Bus outage | Runtime retries publish, DLQ captures failures, realtime dashboard degrades | PARTIAL: prior chaos smoke validates injected event bus timeout recovery |

## Recovery Targets

| Fault | Detection target | Restoration target | Data integrity target |
| --- | ---: | ---: | --- |
| Pod failure | <= 30 s | <= 2 min | No acknowledged workflow lost |
| Node failure | <= 60 s | <= 5 min | No committed record lost |
| PostgreSQL failover | <= 60 s | <= 10 min | No committed transaction lost |
| Redis outage | <= 30 s | <= 5 min after restore | No acknowledged queued workflow lost |
| Event Bus outage | <= 15 s | <= 5 min after restore | No acknowledged event lost |

## Existing DR Assets

- Kubernetes PDBs and topology spread constraints render from Helm.
- Backup CronJobs render for PostgreSQL and Neo4j.
- `infra/k8s/platform/chaos-experiments.yaml` and `infra/k8s/test-runners/chaos-validation-job.yaml` provide a starting point for live drills.
- `tests/e2e-platform/chaos/chaos-recovery.test.ts` validates retry telemetry for an injected downstream timeout.

## Decision

Disaster recovery status: Not production certified.

The platform has recovery design and partial retry evidence, but production DR certification requires live cluster and data-store failover drills with measured recovery times.
