# Enterprise Platform Deployment

This guide deploys the Enterprise AI Operating Platform with Kubernetes, Helm, OpenTelemetry, Prometheus, Grafana, Loki, Tempo, Redis, PostgreSQL, and Neo4j.

## Prerequisites

- Kubernetes 1.27+
- Helm 3.12+
- NGINX ingress controller
- cert-manager
- Prometheus Operator CRDs if `ServiceMonitor` is enabled
- Optional: Istio for retry and circuit-breaker policies
- Optional: Argo Rollouts for canary deployment
- Optional: External Secrets Operator for cloud secret synchronization
- Optional: Chaos Mesh for resilience testing

## Namespaces

```bash
kubectl apply -f infra/k8s/platform/namespaces.yaml
```

## Data Services

For managed production environments, prefer managed PostgreSQL, Redis, and Neo4j. The manifests are provided for self-hosted or lower-environment clusters:

```bash
kubectl apply -f infra/k8s/platform/data-services.yaml
```

## Secrets

Use External Secrets where available:

```bash
kubectl apply -f infra/k8s/platform/secrets-management.yaml
```

Required secret keys include:

- `DATABASE_URL`
- `REDIS_URL`
- `NEO4J_URI`
- `JWT_SECRET`
- service-specific credentials and API keys

## Observability

```bash
helm upgrade --install enterprise-observability infra/helm/observability \
  --namespace enterprise-observability --create-namespace
```

The stack includes:

- OpenTelemetry Collector for OTLP metrics, traces, and logs
- Prometheus for metrics and alert rules
- Grafana for dashboards
- Loki for centralized logs
- Tempo and Jaeger for tracing

## Platform

```bash
helm upgrade --install enterprise-copilot infra/helm/enterprise-copilot \
  --namespace enterprise-ai --create-namespace \
  --values infra/helm/enterprise-copilot/values-production.yaml \
  --set global.image.repository=<registry>/enterprise-copilot \
  --set global.image.tag=<git-sha> \
  --atomic --timeout 10m
```

To render Istio `DestinationRule` and `VirtualService` resilience policies, set `platform.serviceMesh.enabled=true` after Istio CRDs are installed.

## Ingress

Apply additional multi-service ingress if you are not using the Helm-generated ingress objects:

```bash
kubectl apply -f infra/k8s/platform/ingress-gateway.yaml
```

## Verification

```bash
kubectl get pods -n enterprise-ai
kubectl get pods -n enterprise-observability
kubectl rollout status deploy -n enterprise-ai
kubectl port-forward -n enterprise-observability svc/grafana 3000:3000
```

## Rollback

```bash
helm rollback enterprise-copilot -n enterprise-ai
helm history enterprise-copilot -n enterprise-ai
```
