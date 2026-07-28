# Azure Deployment Strategy

## Target architecture
- Azure Kubernetes Service (AKS) for backend services
- Azure App Service / Static Web Apps for frontend
- Azure API Management for gateway and policies
- Azure SQL Database for transactional data
- Azure Cognitive Search or Cosmos DB vector store for RAG
- Azure Blob Storage for documents, transcripts, and artifacts
- Azure Service Bus / Event Grid for messaging
- Azure Key Vault for secrets

## Deployment approach
1. Use IaC templates for environment provisioning.
2. Build and publish Docker images to Azure Container Registry.
3. Deploy backend microservices to AKS.
4. Deploy frontend to static hosting or App Service.
5. Configure secure private endpoints and managed identities.
