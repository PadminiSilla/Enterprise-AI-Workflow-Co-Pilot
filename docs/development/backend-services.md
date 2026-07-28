# Backend Services Development

## Runtime Stack

- TypeScript services
- Express HTTP APIs
- Zod validation
- Pino logging
- Shared error handling middleware in `backend/shared`
- Swagger/OpenAPI at `/openapi.json` and `/docs`
- PostgreSQL with Prisma for `project-service`
- PostgreSQL with Prisma for `auth-service` and `user-service`
- Redis caching for `analytics-service`
- OpenAI client integration for email and meeting intelligence
- BullMQ-compatible multi-agent workspace runtime for orchestration

## Local Environment

Create a local `.env` file or export these variables before starting Docker Compose:

```bash
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OAUTH_TOKEN_ENCRYPTION_KEY=local-development-key
JWT_ACCESS_SECRET=local-development-jwt-secret-change-me-32chars
JWT_ACCESS_EXPIRES_IN=15m
REFRESH_TOKEN_DAYS=30
INTERNAL_SERVICE_SECRET=local-internal-secret-change-me
CORS_ORIGINS=http://localhost:3000
RATE_LIMIT_MAX=300
```

Docker Compose provides:

- PostgreSQL: `postgresql://copilot:copilot@localhost:5432/copilot`
- Redis: `redis://localhost:6379`

## Commands

Install dependencies:

```bash
npm install
```

Build all TypeScript packages:

```bash
npm run build
```

Run unit and smoke tests:

```bash
npm test
```

Run the stack:

```bash
docker compose -f infra/docker/docker-compose.yml up --build
```

Run Prisma migrations for database-backed services:

```bash
npm --workspace auth-service run prisma:migrate
npm --workspace user-service run prisma:migrate
npm --workspace project-service run prisma:migrate
```

## Service Responsibilities

### Project Service

- Project CRUD
- Task CRUD
- Project status and health recalculation
- PostgreSQL persistence through Prisma ORM

### Auth Service

- User registration and login
- JWT access tokens
- Refresh token rotation and revocation
- Bcrypt password hashing
- Password reset token flow
- Email verification token flow
- RBAC policy validation
- API key creation and validation for integrations
- Audit logging to PostgreSQL

### Multi-Agent Workspace

- `orchestrator-agent`, `research-agent`, `summarizer-agent`, `planning-agent`, and `execution-agent`
- BullMQ queue contracts with Redis connection configuration
- Agent-to-agent handoff messages
- Workspace memory for facts, decisions, and artifacts
- Prompt templates per agent
- OpenAI integration with local fallback
- SSE streaming endpoints
- Retry/failure handling through queue job attempts and execution logs

### User Service

- Tenant-scoped user profiles
- Current-user and admin profile APIs
- RBAC-protected profile administration
- Internal service secret protection

### Email Intelligence Service

- Email summarization
- Sentiment analysis
- Priority classification
- Recommended workflow actions
- OpenAI-backed summarization with local fallback
- IMAP and Gmail connector abstractions

### Meeting Intelligence Service

- Transcript upload
- Summary generation
- Speaker identification
- Action item extraction
- Follow-up task generation

### Analytics Service

- Dashboard-ready payloads
- KPI calculations
- Redis caching
- Aggregation boundary for workflow, agent, project, and RAG metrics

### Integration Service

- Slack, Notion, and GitHub connector adapters
- OAuth URL generation
- OAuth token storage abstraction
- Webhook framework
