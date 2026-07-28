# Runtime Validation

This document captures the validation checklist and static results for the Enterprise AI Workflow Copilot platform.

## Validation goals
- Confirm full local runtime bring-up.
- Validate authenticated workflow creation and execution.
- Validate diagram workflow creation and export.
- Validate BullMQ queue processing, retries, dead-letter behavior, and malformed-job failure.
- Validate JWT, refresh, RBAC, tenant isolation, and internal API auth.
- Validate Prometheus metrics, OpenTelemetry initialization, trace propagation, and auditing.

## Runtime validation checklist

### Environment
- [ ] Node.js 20+ and npm installed
- [ ] Docker Engine and Docker Compose CLI installed
- [ ] PostgreSQL and Redis available via Compose
- [ ] `INTERNAL_SERVICE_SECRET`, `JWT_SECRET`, and `OPENAI_API_KEY` configured as needed

### Install and build
- [ ] `npm install`
- [ ] `npm run bootstrap`
- [ ] `npm run prisma:generate`
- [ ] `npm run build`

### Database migration
- [ ] `npx prisma migrate deploy --schema backend/shared/prisma/schema.prisma`
- [ ] `npm --workspace backend/auth-service exec prisma migrate deploy --schema prisma/schema.prisma`
- [ ] `npm --workspace backend/user-service exec prisma migrate deploy --schema prisma/schema.prisma`
- [ ] `npm --workspace backend/project-service exec prisma migrate deploy --schema prisma/schema.prisma`
- [ ] `npm --workspace backend/diagram-agent-service exec prisma migrate deploy --schema prisma/schema.prisma`

### Service startup
- [ ] `docker compose -f infra/docker/docker-compose.yml up --build -d`
- [ ] `http://localhost:8101/health`
- [ ] `http://localhost:8111/health`
- [ ] `http://localhost:8103/health`
- [ ] `http://localhost:8104/health`
- [ ] `http://localhost:8120/health`
- [ ] `http://localhost:8112/health`
- [ ] `http://localhost:8109/health`
- [ ] `http://localhost:8080/health`

### Workflow and queue validation
- [ ] create and execute a tenant-scoped workflow
- [ ] validate orchestrator event stream and SSE delivery
- [ ] validate queue job completion in Redis/BullMQ
- [ ] validate malformed job failure and retry semantics
- [ ] validate workflow persistence and audit entries

### Security validation
- [ ] JWT auth and refresh token behavior
- [ ] RBAC authorization enforcement
- [ ] tenant isolation enforcement
- [ ] unauthorized access is rejected
- [ ] SSE authorization or internal auth enforced where required

### Observability validation
- [ ] Prometheus metrics endpoints are accessible
- [ ] OpenTelemetry initialization is present for instrumented services
- [ ] correlation IDs are propagated in requests and logs
- [ ] structured logs and audit events are persisted
- [ ] trace propagation across service calls is available

### Stress and resilience
- [ ] concurrent workflows execute correctly
- [ ] multiple tenant isolation scenarios succeed
- [ ] Redis reconnect behavior is stable under transient failures
- [ ] worker retry behavior is exercised
- [ ] api-gateway can tolerate backend startup order variance

## Current static validation status
- Service readiness checks and health endpoints were added for missing cases.
- Integration service URL mappings were corrected for workflow creation.
- CI install commands were aligned with repository lockfile state.
- Live execution of this checklist is pending until Node.js and Docker are available.
