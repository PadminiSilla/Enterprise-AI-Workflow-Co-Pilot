# RC-2 Kubernetes Deployment Report

Generated: 2026-06-03

## Tooling

| Tool | Status |
| --- | --- |
| Helm | PASS: `v4.2.0+g0646808` |
| kubectl client | PASS: `v1.34.1` |
| kubectl current context | BLOCKED: current context is not set |

## Static Validation

| Check | Status |
| --- | --- |
| Helm dependency build: `infra/helm/enterprise-copilot` | PASS |
| Helm lint: `infra/helm/enterprise-copilot` | PASS |
| Helm template: `infra/helm/enterprise-copilot` | PASS |
| Helm dependency build: `infra/helm/observability` | PASS |
| Helm lint: `infra/helm/observability` | PASS |
| Helm template: `infra/helm/observability` | PASS |

## Install Validation

Not run. No Kubernetes context is configured on this workstation, so namespace validation, health checks, and smoke tests cannot be executed honestly.

## Evidence

`docs/reports/deployment-verification-suite.json`

