# Infrastructure as Code

This folder contains Terraform manifests for provisioning Azure production infrastructure for Enterprise AI Workflow Copilot.

## Contents
- `provider.tf` — AzureRM provider configuration.
- `variables.tf` — environment and resource configuration.
- `main.tf` — Resource Group, AKS, ACR, Key Vault, Log Analytics.
- `outputs.tf` — exported values for deployment pipelines.
- `terraform.tfvars.example` — sample variable values.

## Usage
1. Install Terraform 1.5+.
2. Authenticate with Azure CLI: `az login`.
3. Initialize Terraform:

```bash
cd infra/iac/terraform
terraform init
```

4. Review and set values in `terraform.tfvars` or pass `-var` flags.
5. Apply infrastructure:

```bash
terraform apply -var-file="terraform.tfvars"
```

## Notes
- The `azurerm` provider requires Azure credentials in your environment.
- Outputs include the AKS cluster name, ACR login server, and Key Vault URI for Helm deployments and secrets management.
