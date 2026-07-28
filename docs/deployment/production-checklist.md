# Production Deployment Checklist

Use this checklist to prepare the platform for production deployment.

## Infrastructure
- [ ] Provision Azure resources with Terraform: Resource Group, AKS, ACR, Key Vault, Log Analytics, and network.
- [ ] Create separate staging and production environments.
- [ ] Ensure AKS cluster has cluster autoscaler enabled and node pools sized for expected load.
- [ ] Configure private endpoints for Azure SQL, Storage, and other sensitive services.

## Deployment
- [ ] Build Docker images for backend services and frontend.
- [ ] Push images to Azure Container Registry.
- [ ] Deploy backend services to AKS using Helm charts.
- [ ] Deploy frontend to Azure Static Web Apps or App Service.
- [ ] Configure API gateway traffic routing and TLS certificates.

## Security
- [ ] Store secrets in Azure Key Vault and avoid checking them into Git.
- [ ] Use managed identities for service-to-service authentication.
- [ ] Enforce RBAC, network policies, and Azure policy definitions.
- [ ] Validate CORS origins, authentication headers, and rate limits.

## Observability
- [ ] Install Prometheus and Grafana in AKS.
- [ ] Deploy OpenTelemetry Collector to capture traces.
- [ ] Configure centralized logs to Azure Monitor, Loki, or Elasticsearch.
- [ ] Create dashboards for service latency, error rates, CPU utilization, and request volume.

## Release validation
- [ ] Run end-to-end smoke tests after deployment.
- [ ] Validate staging environment before promoting to production.
- [ ] Confirm API gateway routes and frontend login flows.
- [ ] Monitor metrics and logs for at least one load cycle.

## Rollout and rollback
- [ ] Use canary or blue-green deployment patterns.
- [ ] Keep a rollback plan for the previous stable version.
- [ ] Monitor readiness probes and health checks during rollout.
