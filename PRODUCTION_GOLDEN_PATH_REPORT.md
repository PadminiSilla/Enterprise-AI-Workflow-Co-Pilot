# RC-6 Production Golden Path Report

RC-6 date: 2026-06-08

## Scope

Production golden path:

Copilot -> Workflow Studio -> Marketplace -> Runtime -> Event Bus -> Memory -> Planning -> Observability

## Execution Status

The complete deployed production golden path was not executed because no Kubernetes context is configured. Screenshots, live traces, metrics, and logs could not be captured honestly.

## Static Path Readiness

| Step | Status | Notes |
| --- | --- | --- |
| Copilot / Frontend | PASS static | Frontend service and ingress render. |
| Workflow Studio | PASS static | BFF, workflow, and runtime services render. |
| Marketplace | PASS prior certification | RC-4A marketplace hardening evidence exists. |
| Runtime | PASS static | Runtime service, probes, HPA, and telemetry render. |
| Event Bus | PASS static | Event Bus service, probes, HPA, and telemetry render. |
| Memory | PASS static | Memory Graph service, probes, HPA, and telemetry render. |
| Planning | PASS static | Planning engine service renders. |
| Observability | PASS static | Prometheus, Grafana, OTEL, Loki, Tempo, and Jaeger render. |

## Required Capture Package

- Browser screenshots of frontend, workflow studio, marketplace, command center, and observability dashboards.
- End-to-end trace from user action through BFF, Runtime, Event Bus, Memory Graph, Planning, and agent execution.
- Metrics snapshot for request latency, event throughput, queue depth, DLQ depth, and cache hit rate.
- Logs for trace-correlated workflow execution.

## Decision

Production golden path status: Blocked pending live deployment.

The static path is ready to test, but RC-6 cannot certify the production golden path without live execution evidence.
