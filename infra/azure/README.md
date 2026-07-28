# Azure Infrastructure

This folder contains Azure deployment artifacts for the Enterprise AI Workflow Copilot platform.

## Contents
- `terraform/` templates for AKS, ACR, Key Vault, Log Analytics, and storage.
- Environment-specific var files for `staging` and `production`.
- Azure deployment guidance for container registry, Kubernetes, and secret management.

## Deployment pattern
1. Provision Azure resources with Terraform.
2. Publish container images to Azure Container Registry.
3. Deploy backend services to AKS using Helm.
4. Configure observability with Prometheus, Grafana, OpenTelemetry, and centralized logs.

## Secrets management
- Store all production secrets in Azure Key Vault.
- Use Kubernetes secrets for runtime service configuration when necessary.
- Never commit secret values to version control.

## Getting started
```bash
cd infra/azure/terraform
terraform init
terraform plan -var-file=staging.tfvars
```