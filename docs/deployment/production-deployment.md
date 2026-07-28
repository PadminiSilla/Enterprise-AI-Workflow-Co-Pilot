# Production Deployment

This document describes the production deployment flow for Enterprise AI Workflow Copilot.

## Infrastructure

The production stack is designed for Azure AKS and includes:

- Managed Kubernetes cluster via Terraform
- Azure Container Registry for container images
- Azure Key Vault for secret management
- Azure Log Analytics and OpenTelemetry for observability
- Prometheus and Grafana for metrics and dashboards

## Kubernetes and Helm

Deploy the platform with the Helm chart in `infra/helm/enterprise-copilot`.

### Environments

- `infra/helm/enterprise-copilot/values-staging.yaml`
- `infra/helm/enterprise-copilot/values-production.yaml`

Each environment file configures hostnames, ingress TLS secrets, and secret bindings.

### Deploy command

```bash
helm upgrade --install enterprise-copilot infra/helm/enterprise-copilot \
  --namespace enterprise-ai --create-namespace \
  --values infra/helm/enterprise-copilot/values-production.yaml \
  --set global.image.repository=<ACR_LOGIN_SERVER>/enterprise-copilot \
  --set global.image.tag=<IMAGE_TAG>
```

## CI/CD

GitHub Actions pipelines are used to:

- validate code with linting and tests
- build and push Docker images to ACR
- deploy staging and production releases to AKS
- support rollbacks on failed upgrades

## Observability

- Application containers export OTLP traces to an OpenTelemetry collector.
- Prometheus scrapes service metrics through Kubernetes service discovery.
- Grafana is deployed for dashboards and monitoring.

## Secrets management

Production secrets should be stored in Azure Key Vault and injected into Kubernetes as secrets.

- The Helm chart uses `global.keyVault.existingSecretName` to reference an existing secret.
- The deployment pipeline should ensure `enterprise-ai-secrets` is synced into the `enterprise-ai` namespace.

## Rollbacks

The deployment workflow includes rollback support for failed Helm upgrades:

```bash
helm rollback enterprise-copilot 1 --namespace enterprise-ai
```

For GitHub Actions, failed deploys trigger a rollback step that returns the chart to the prior revision.

## Validation

After deploying, validate with:

```bash
kubectl get pods -n enterprise-ai
kubectl get svc -n enterprise-ai
kubectl get ingress -n enterprise-ai
kubectl logs deploy/enterprise-copilot-api-gateway -n enterprise-ai
```
