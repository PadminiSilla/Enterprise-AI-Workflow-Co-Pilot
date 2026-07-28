# Diagram Agent Service

Production diagram generation service for the Enterprise AI Workflow Copilot. It accepts a natural language prompt, asks an AI provider for strict structured diagram JSON, validates it with Zod, maps it into editable Excalidraw elements, persists the scene, and exposes save/load/export APIs for the enterprise console.

## Architecture

- `domain/` owns request schemas and validation contracts.
- `prompts/` owns AI prompt templates and deterministic fallback generation.
- `infrastructure/ai/` abstracts OpenAI, Anthropic, and no-AI fallback providers with timeout and retry handling.
- `mappers/` converts structured diagram JSON into Excalidraw scenes.
- `infrastructure/persistence/` wraps Prisma access behind a repository.
- `services/` contains tenant-aware application use cases and event publishing.
- `controllers/` adapts HTTP requests into service calls.
- `routes/` registers versioned API routes and generation rate limiting.

The structured diagram is stored in `metadata.structuredDiagram` alongside the Excalidraw scene so future renderers can add BPMN, sequence diagrams, infrastructure diagrams, Terraform, Kubernetes, and real-time collaboration without changing the initial API contract.

## Environment

Required:

- `DATABASE_URL` - PostgreSQL connection string.

Recommended:

- `INTERNAL_SERVICE_SECRET` - required when called through the API gateway.
- `REDIS_URL` - BullMQ event publishing, defaults to `redis://redis:6379`.
- `OPENAI_API_KEY` - enables OpenAI generation.
- `OPENAI_MODEL` - defaults to `gpt-4o-mini`.
- `DIAGRAM_AI_PROVIDER` - `openai`, `anthropic`, or `none`.
- `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` - optional Claude provider.
- `AI_REQUEST_TIMEOUT_MS` - defaults to `30000`.
- `AI_MAX_RETRIES` - defaults to `3`.
- `DIAGRAM_RATE_LIMIT_MAX` - defaults to `120`.
- `DIAGRAM_RATE_LIMIT_WINDOW_MS` - defaults to `60000`.
- `CORS_ORIGINS` - comma-separated browser origins.
- `OTEL_EXPORTER_OTLP_ENDPOINT` - optional OpenTelemetry endpoint.

## API

- `GET /health`
- `GET /metrics`
- `GET /openapi.json`
- `GET /docs`
- `GET /api/v1/diagrams`
- `POST /api/v1/diagrams`
- `POST /api/v1/diagrams/generate`
- `POST /api/v1/diagrams/workflow`
- `POST /api/v1/diagrams/convert-mermaid`
- `POST /api/v1/diagrams/mermaid`
- `GET /api/v1/diagrams/:diagramId`
- `PUT /api/v1/diagrams/:diagramId`
- `GET /api/v1/diagrams/:diagramId/export`
- `GET /api/v1/diagrams/:diagramId/versions`
- `GET /api/v1/diagrams/:diagramId/subscribe`
- `GET /api/v1/projects/:projectId/diagrams`
- `POST /api/v1/projects/:projectId/diagrams`

## Request Example

```json
{
  "title": "Enterprise AI workflow architecture",
  "diagramType": "architecture",
  "prompt": "User -> API Gateway -> Orchestrator Agent -> Planning Agent -> Workflow Engine -> PostgreSQL and Redis"
}
```

## Scripts

- `npm run dev` - run with `tsx`.
- `npm run build` - generate Prisma client and compile TypeScript.
- `npm run start` - start compiled service.
- `npm run test` - run unit tests.
- `npm run prisma:migrate` - create/apply Prisma migrations.
- `npm run prisma:generate` - generate Prisma client.

## Docker

The service exposes port `8112`. Build from the repository root so Docker can include the shared workspace package:

```bash
docker build -f backend/diagram-agent-service/Dockerfile -t enterprise-diagram-agent-service .
docker run --env-file .env -p 8112:8112 enterprise-diagram-agent-service
```
