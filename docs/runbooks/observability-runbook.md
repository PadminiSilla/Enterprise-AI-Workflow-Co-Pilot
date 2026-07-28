# Observability Runbook

## Telemetry Flow

Services emit OTLP telemetry to `otel-collector:4317` or `otel-collector:4318`.

- Metrics flow to Prometheus.
- Logs flow to Loki.
- Traces flow to Tempo and may also be viewed in Jaeger.
- Grafana provides dashboards over all three.

## Correlation Model

Every request should carry:

- `x-tenant-id`
- `x-user-id`
- `x-correlation-id`

The orchestration BFF propagates these headers to downstream services. Use `correlationId` to move from logs to traces to workflow replay.

## Dashboards

Primary dashboard:

- Enterprise AI Operating Platform

Panels:

- BFF request rate
- Runtime p95 latency
- BFF aggregation count
- Service error rate
- Pod restarts
- Queue depth

## Alerts

Critical:

- sustained 5xx rate
- BFF unavailable
- workflow runtime unavailable
- PostgreSQL unavailable
- Redis unavailable
- Neo4j unavailable

Warning:

- pod restart spikes
- HPA maxed out
- event queue lag
- memory graph latency
- high authorization denial rate

## Useful Queries

Prometheus:

```promql
sum(rate(orchestration_bff_http_request_duration_seconds_count[5m])) by (route)
histogram_quantile(0.95, sum(rate(orchestration_bff_http_request_duration_seconds_bucket[5m])) by (le, route))
sum(rate(orchestration_bff_http_request_duration_seconds_count{status_code=~"5.."}[5m]))
```

Loki:

```logql
{namespace="enterprise-ai"} |= "correlationId"
{namespace="enterprise-ai", app_kubernetes_io_component="orchestration-bff-service"} |= "ERROR"
```
