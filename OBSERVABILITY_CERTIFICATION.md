# RC-6 Observability Certification

RC-6 date: 2026-06-08

## Scope

Certification of dashboards, alerts, traces, logs, and SLO coverage for production launch readiness.

## Static Observability Evidence

| Area | Result | Evidence |
| --- | --- | --- |
| Metrics | PASS static | Prometheus chart, scrape annotations, and ServiceMonitor resources render. |
| Dashboards | PASS static | Grafana provisioning includes an Enterprise AI platform dashboard. |
| Traces | PASS static | OTEL collector and service OTEL environment variables are configured. |
| Logs | PASS static | Loki is included in the observability chart and OTEL log pipeline. |
| Alerts | PARTIAL | Prometheus alert rules include high error rate and pod restart signals. |
| SLO coverage | PARTIAL | RC-5 SLOs exist, but production SLO burn-rate alerts are not fully encoded. |

## Required Production Dashboards

- API Gateway request rate, latency, and error rate.
- BFF aggregation latency and websocket sessions.
- Runtime queue depth, retry rate, execution latency, and worker saturation.
- Event Bus publish/replay latency, DLQ depth, and DLQ age.
- Memory Graph retrieval latency, Neo4j saturation, and cache hit rate.
- Authorization decision latency and deny rate.
- Frontend Web Vitals and client-side error rate.

## Decision

Observability status: Production candidate foundation present; live certification blocked.

The observability stack is structurally present. RC-6 production certification requires dashboard screenshots, trace samples, alert firing/resolution evidence, and SLO burn-rate coverage from a live cluster.
