# CI/CD Pipelines

Pipeline definitions and deployment automation for the platform.

## Contents
- GitHub Actions CI workflow for linting, tests, and deployment.
- Azure DevOps pipeline template for build and release stages.
- Terraform-based infrastructure provisioning.
- Helm-based AKS deployments with canary-ready release flow.

## Workflow structure
- `ci.yml` validates code and runs frontend lint/test.
- `deploy.yml` builds Docker images, pushes to ACR, and deploys into AKS.
- `azure-devops.yml` is a scaffold for Azure-native validation and image build stages.

## Environment promotion
- Use the `staging` branch for pre-production validation.
- Merge to `main` for production deployment.
- Store secrets in GitHub Actions secrets or Azure Key Vault.
