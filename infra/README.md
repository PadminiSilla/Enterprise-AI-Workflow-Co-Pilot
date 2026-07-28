# Infrastructure

Production infrastructure includes:

- Helm chart for the Enterprise AI platform in `infra/helm/enterprise-copilot`
- Helm chart for observability in `infra/helm/observability`
- Kubernetes platform manifests in `infra/k8s/platform`
- GitHub Actions CI/CD in `.github/workflows/platform-cicd.yml`
- Deployment docs in `docs/deployment/enterprise-platform-deployment.md`
- Operational runbooks in `docs/runbooks`

Core operational capabilities:

- namespaces, quotas, limit ranges, network policies
- multi-service ingress and service discovery
- HPA, PDB, startup/readiness/liveness probes
- OpenTelemetry, Prometheus, Grafana, Loki, Tempo, Jaeger
- service mesh retry and circuit-breaker policies
- canary rollout examples
- PostgreSQL, Redis, Neo4j manifests and backup CronJobs
- External Secrets integration
- Chaos Mesh experiments

## Production Deployment

- `infra/helm/enterprise-copilot` - Helm chart for application services, autoscaling, ingress, secrets injection, and observability.
- `infra/helm/observability` - Helm chart for Prometheus, Grafana, Loki, Tempo, Jaeger, and OpenTelemetry collector.
- `infra/iac/terraform` - Terraform templates for Azure resource provisioning.
- `infra/k8s/platform` - raw Kubernetes manifests for namespaces, data services, ingress, resilience, secrets, canary rollout, and chaos tests.

## Environment Configuration

- Use `infra/helm/enterprise-copilot/values-staging.yaml` and `values-production.yaml` for staging and production deploys.
- Validate manifests locally with `helm template enterprise-copilot infra/helm/enterprise-copilot --values infra/helm/enterprise-copilot/values.yaml`.
- Manage secrets through Azure Key Vault or External Secrets Operator.
- Configure ingress hostnames and TLS per environment with cert-manager.
