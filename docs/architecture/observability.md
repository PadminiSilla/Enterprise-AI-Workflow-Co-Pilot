# Observability Architecture

This document defines observability for the Enterprise AI Workflow Copilot platform.

## Monitoring stack
- Prometheus collects metrics from services deployed in AKS.
- Grafana visualizes service health, request latency, error rate, and infrastructure capacity.
- Service metrics include API gateway throughput, backend response times, and agent execution performance.

## Tracing
- OpenTelemetry Collector is deployed as a Kubernetes daemonset or sidecar.
- Backend services emit traces using OTLP over HTTP/gRPC.
- Traces correlate requests across API gateway, auth, orchestration, and intelligence services.
- Export traces to Azure Monitor Application Insights or another OTLP-compatible backend.

## Logging
- Centralized logs capture stdout/stderr from Kubernetes pods.
- Logs are forwarded to Azure Monitor Logs or Loki for searchable retention.
- Use structured JSON logs and include correlation IDs for trace linkage.

## Alerting
- Define alerts for:
  - pod crash loops or startup failures
  - high error rate (> 2% of requests)
  - request latency above SLA thresholds
  - cluster CPU or memory saturation
- Connect alerts to Teams, email, or PagerDuty using Grafana Alertmanager or Azure Monitor Alerts.
