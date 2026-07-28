# RC6 Risk Register

RC-6 date: 2026-06-08

## Risks

| ID | Severity | Risk | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| RC6-001 | Critical | No Kubernetes context configured | Live production deployment cannot be validated | Configure AKS/EKS/GKE context and rerun RC-6 deployment validation | Platform Engineering |
| RC6-002 | High | Service mesh not live-validated | mTLS, retries, circuit breakers, and fault injection may not behave as designed | Install mesh, enforce STRICT mTLS, run policy and fault tests | SRE |
| RC6-003 | High | DR drills not executed | Recovery times and data integrity are unproven under failure | Execute pod, node, database, Redis, and Event Bus outage drills | SRE |
| RC6-004 | High | Production golden path not captured | End-to-end deployed workflow evidence is missing | Run golden path and capture traces, screenshots, metrics, logs | Release Manager |
| RC6-005 | Medium | Promotion pipeline lacks live production rollback evidence | Failed deploys could exceed recovery objective | Rehearse Helm rollback and canary abort in staging | Release Engineering |
| RC6-006 | Medium | SLO burn-rate alerting is incomplete | Incidents may be detected too late | Add burn-rate alerts for API, runtime, event, memory, and websocket SLOs | Observability |
| RC6-007 | Low | Some service URL values assume release-generated names | Truncated service names may require explicit service aliasing for long components | Add deterministic short service-name overrides or service aliases | Platform Engineering |

## Residual Risk

Residual risk is not acceptable for Production Launch Candidate because one Critical and three High risks remain open.

## Risk Decision

Overall RC-6 risk posture: High until live cluster validation is complete.
