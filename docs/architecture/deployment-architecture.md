# Deployment Architecture

This architecture document describes how the platform is deployed in Azure for production.

## Core deployment model
- Backend microservices run in Azure Kubernetes Service (AKS).
- The API gateway terminates incoming traffic and routes requests to internal services.
- The frontend is hosted using Azure Static Web Apps or App Service for global distribution.
- Azure Container Registry stores container images.
- Azure Key Vault manages production secrets and credentials.

## Networking
- A dedicated Azure Virtual Network isolates platform traffic.
- Private endpoints connect AKS to Azure SQL, Blob Storage, and Cognitive Search.
- Ingress traffic is secured with TLS and an Azure Application Gateway or NGINX Ingress Controller.
- Services communicate with internal DNS names across the cluster.

## Scalability
- AKS node pools support horizontal autoscaling.
- Kubernetes Horizontal Pod Autoscalers (HPAs) scale service pods based on CPU/memory and custom metrics.
- ACR and Azure storage scale independently for container registry and blob persistence.

## Observability and tracing
- Prometheus scrapes service metrics from Kubernetes endpoints.
- Grafana presents dashboards for performance, errors, and capacity.
- OpenTelemetry Collector captures distributed traces and exports them to Azure Monitor or a compatible backend.
- Centralized logs are streamed to Azure Monitor Logs or a dedicated log store.

## Environments
- `staging` and `production` environments are defined with separate Terraform workspaces and Kubernetes namespaces.
- Each environment has distinct values for resource sizing, image tags, and secrets.
- Shared infrastructure patterns are reused with environment-specific overrides.
