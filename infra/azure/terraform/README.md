# Azure Terraform Infrastructure

This folder contains Terraform templates for provisioning the Azure environment for the Enterprise AI Workflow Copilot platform.

## Components
- Azure Resource Group
- Azure Container Registry (ACR)
- Azure Kubernetes Service (AKS)
- Azure Key Vault
- Azure Log Analytics workspace
- Azure Blob Storage for artifacts and persistence
- Azure Application Insights / Monitoring

## Environments
- `staging` and `production` are managed by separate Terraform var files.
- Use workspaces or environment-specific backends to isolate state.

## Commands
```bash
cd infra/azure/terraform
terraform init
terraform fmt
terraform validate
terraform plan -var-file=staging.tfvars
terraform apply -var-file=staging.tfvars
```

## Secrets
- Store sensitive values in Azure Key Vault.
- Use Terraform `azurerm_key_vault_secret` resources for managed secrets.
- Do not commit secrets to Git.
