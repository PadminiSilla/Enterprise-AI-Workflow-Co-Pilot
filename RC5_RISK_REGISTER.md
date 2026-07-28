# RC5 Risk Register

RC-5 date: 2026-06-08

## Risks

| ID | Severity | Risk | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| RC5-001 | High | No committed high-volume load harness | Performance claims cannot be reproduced automatically in CI or pre-prod | Add k6/Artillery suites under `tests/performance` with JSON export | Performance Engineering |
| RC5-002 | High | Limited chaos evidence | Real dependency outages under load may expose retry storms or recovery gaps | Run Redis/PostgreSQL/Event Bus/agent kill drills during enterprise profile | SRE |
| RC5-003 | Medium | DLQ behavior not fully load-tested | Poison events could accumulate silently | Add DLQ age/depth alerts and replay tests | Event Platform |
| RC5-004 | Medium | Memory graph growth not benchmarked at large node counts | Context retrieval P95 may degrade as graph grows | Benchmark at 1M, 10M, and 50M nodes | Memory Platform |
| RC5-005 | Medium | Websocket fanout needs soak evidence | Dashboard update latency may degrade at 1,000 sessions | Add websocket soak with reconnect and browser error telemetry | Frontend Platform |
| RC5-006 | Medium | Data-store HA not represented by local compose | Local Redis/PostgreSQL/Neo4j topology is not production HA | Use managed HA stores or clustered deployment for enterprise pilots | Platform Engineering |
| RC5-007 | Low | Capacity estimates are modeled rather than measured | Over/under-provisioning risk | Compare model to load telemetry after first enterprise load run | Capacity Planning |

## Residual Risk

Residual risk is acceptable for controlled enterprise scale pilots with SRE supervision. It is not acceptable for unsupervised general availability until RC5-001 and RC5-002 are closed.

## Risk Decision

Overall RC-5 risk posture: Moderate.

No Critical risks remain for Enterprise Scale Ready. Two High risks block Production Launch Candidate status.
