# System Design

## Platform overview

Enterprise AI Workflow Copilot is an enterprise orchestration platform for AI-enabled workflows, knowledge retrieval, project management, and email/meeting intelligence.

The platform is built from the following layers:

- `frontend/apps/enterprise-console` — user-facing dashboard and workspace.
- `backend/api-gateway` — unified tenant-aware entry point and service router.
- `backend/*-service` — domain-specific backend services.
- `backend/shared` — reusable server, security, logging, schema, and OpenAPI utilities.
- `infra/docker` — local Docker Compose topology for end-to-end validation.
- `orchestration` — workflow definitions, agent templates, and execution graphs.

## Architectural components

```mermaid
flowchart LR
  Browser[Browser / Console] -->|HTTPS| APIGateway[API Gateway]
  APIGateway --> AuthService[Auth Service]
  APIGateway --> UserService[User Service]
  APIGateway --> TenantService[Tenant Service]
  APIGateway --> ProjectService[Project Service]
  APIGateway --> WorkflowService[Workflow Service]
  APIGateway --> OrchestrationEngine[Orchestration Engine]
  APIGateway --> RagService[RAG Service]
  APIGateway --> EmailService[Email Intelligence]
  APIGateway --> MeetingService[Meeting Intelligence]
  APIGateway --> AnalyticsService[Analytics Service]
  APIGateway --> IntegrationService[Integration Service]
  APIGateway --> DiagramService[Diagram Service]
  AuthService --> Postgres[PostgreSQL]
  UserService --> Postgres
  ProjectService --> Postgres
  AnalyticsService --> Redis[Redis]
  OrchestrationEngine --> Redis
  EmailService --> OpenAI[OpenAI / LLM]
  MeetingService --> OpenAI
  OrchestrationEngine --> OpenAI
  RagService --> VectorStore[Embeddings/Vector Store]
```
```

## Service responsibilities

- **API Gateway**: request authentication, tenant propagation, service routing, CORS, rate limiting, and consistent error handling.
- **Auth Service**: user registration, login, JWT/refresh lifecycle, API key issuance, password reset, email verification, and audit logging.
- **User Service**: user profile storage and authorization checks.
- **Tenant Service**: tenant metadata and membership validation.
- **Project Service**: project/task CRUD, status evaluation, and tenant-scoped planning data.
- **Workflow Service**: workflow definitions and trigger orchestration.
- **Orchestration Engine**: agent execution, streaming, queue processing, and multi-agent handoff.
- **RAG Service**: contextual retrieval and grounding for knowledge queries.
- **Email Intelligence Service**: email summarization, sentiment, action suggestions.
- **Meeting Intelligence Service**: transcript ingestion, action extraction, and summaries.
- **Analytics Service**: dashboard metrics and KPI calculations.
- **Integration Service**: connector discovery, OAuth token exchange, and webhook delivery.
- **Diagram Service**: Excalidraw-compatible diagram generation and storage.

## Data flow

1. A browser request arrives at `api-gateway`.
2. `api-gateway` authenticates the request using JWT or API key.
3. It injects tenant headers and forwards the call to the correct backend service.
4. Services validate payloads using `zod` and shared middleware.
5. Domain services persist state in PostgreSQL, Redis, or local storage.
6. The orchestration engine may invoke external LLMs, cache state in Redis, and emit streaming events.

## Deployment boundaries

- Use Docker Compose locally for integration validation.
- Use Azure infrastructure and AKS for production deployment.
- Keep sensitive secrets in `.env` for local development and in Azure Key Vault for production.

## Design principles

- Tenant isolation through metadata and `x-tenant-id` headers.
- Shared security middleware for CORS, rate limiting, and input sanitization.
- Service-level API contracts with `API_REFERENCE.md` and OpenAPI docs.
- Reuse shared backend utilities to reduce duplicate server and validation code.
- Separate UI from API logic to maintain a clean frontend architecture.

## Recommended improvements

- Migrate repeated service startup and config logic into `backend/shared`.
- Add centralized seeding and demo data generation for all services.
- Increase test coverage for each service to at least 80%.
- Add e2e coverage for the local Docker Compose stack.
- Add a shared vector store service for RAG in production.
