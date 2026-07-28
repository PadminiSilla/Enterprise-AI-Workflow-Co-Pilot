# RC-6 Kubernetes Production Report

RC-6 date: 2026-06-08

## Scope

Production deployment review for API Gateway, BFF, Runtime Engine, Event Bus, Agent Registry, Memory Graph, Collaboration, Authorization, and Frontend.

## Validation Summary

| Check | Result |
| --- | --- |
| `kubectl config current-context` | FAIL: current context is not set |
| `helm lint infra/helm/enterprise-copilot -f infra/helm/enterprise-copilot/values-production.yaml` | PASS |
| `helm lint infra/helm/observability -f infra/helm/observability/values.yaml` | PASS |
| `helm template rc6-validation infra/helm/enterprise-copilot -f infra/helm/enterprise-copilot/values-production.yaml` | PASS |

## Production Controls Present

| Control | Status | Evidence |
| --- | --- | --- |
| Readiness probes | PASS static | Helm deployment template uses `/ready` on every enabled service. |
| Liveness probes | PASS static | Helm deployment template uses `/health` on every enabled service. |
| Startup probes | PASS static | Helm deployment template uses `/health` with extended startup tolerance. |
| Autoscaling | PASS static | HPA resources render for services with autoscaling enabled. |
| Networking | PASS static | ClusterIP services, namespace controls, NetworkPolicy, and ingress templates are present. |
| Ingress | PASS static | Frontend, API Gateway, BFF, and Grafana ingress with TLS secrets are configured. |
| Pod disruption controls | PASS static | PDBs are generated for enabled services. |
| Security context | PASS static | Non-root pods, seccomp RuntimeDefault, no privilege escalation, and dropped capabilities are configured. |
| Observability hooks | PASS static | Prometheus scrape annotations and ServiceMonitors are generated. |

## Remediation Completed During RC-6

The Helm chart previously generated overlong Kubernetes object names for long component names. Deployment, Service, Ingress, HPA, PDB, topology spread selectors, and ServiceMonitor names now use a consistently truncated component name so Kubernetes DNS label limits are respected.

## Deployment Status

Live production deployment was not executed because no Kubernetes context is configured on this workstation. This blocks validation of live readiness, liveness, autoscaling behavior, service networking, ingress routing, and pod health.

## Decision

Kubernetes production status: Static validation passed; live deployment blocked.

This phase does not meet full RC-6 production certification requirements until a target cluster context is configured and the chart is installed successfully.
