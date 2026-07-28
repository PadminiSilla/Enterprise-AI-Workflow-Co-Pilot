# RC-6 Service Mesh Report

RC-6 date: 2026-06-08

## Scope

Service mesh validation for mTLS, traffic policy, retries, circuit breakers, and fault injection across production platform services.

## Validation Summary

| Capability | Result | Evidence |
| --- | --- | --- |
| mTLS | BLOCKED | No live mesh control plane or namespace injection state can be validated without a Kubernetes context. |
| Traffic policies | PARTIAL | `infra/k8s/platform/runtime-resilience.yaml` defines an Istio `DestinationRule` for BFF circuit breaking. |
| Retries | PARTIAL | Application retry behavior is validated in the existing chaos smoke test; mesh-level retry policy needs live validation. |
| Circuit breakers | PARTIAL | DestinationRule defines connection pool and outlier detection for BFF. |
| Fault injection | BLOCKED | Fault injection requires a running mesh and target services. |

## Required Production Mesh Controls

- Namespace sidecar injection enabled for `enterprise-ai`.
- PeerAuthentication set to STRICT mTLS.
- DestinationRules for BFF, Runtime, Event Bus, Memory Graph, Agent Registry, Authorization, and Collaboration.
- VirtualServices with bounded retries and route-level timeouts.
- Outlier detection for unhealthy downstream instances.
- Fault injection drills for timeout, abort, and partial degradation behavior.

## Decision

Service mesh status: Not production certified.

Static mesh assets exist, but RC-6 requires live mTLS proof, traffic policy enforcement, retry/circuit-breaker observation, and controlled fault injection in a cluster.
