# Runtime Verification Summary

Date: 2026-05-21

Summary
- Completed a static runtime stabilization pass across repository manifests, service startup orchestration, integration test mappings, and runtime docs.
- Found and fixed repository issues that would block local bring-up and CI execution.
- Live runtime startup and end-to-end validation are still pending because this session lacks Node.js, npm, and Docker.

Audit findings
- Fixed malformed `backend/shared/package.json` JSON in `devDependencies`.
- Removed a duplicate `lint` script from root `package.json`.
- Updated CI workflow to use `npm install` until a committed `package-lock.json` exists.
- Added application-level `/health` readiness support for `orchestrator-agent`.
- Added stronger Compose dependency wiring for `analytics-service`.
- Corrected integration test service port mapping for workflow execution.

What remains to run on your machine or CI
1. Install prerequisites
   - Node.js 20+, npm
   - Docker Desktop or Docker Engine + Compose CLI
2. Run from repository root

```bash
npm install
npm run bootstrap
npm run prisma:generate
npm run build
docker compose -f infra/docker/docker-compose.yml up --build -d
```

3. Verify runtime health checks
   - http://localhost:8101/health
   - http://localhost:8111/health
   - http://localhost:8103/health
   - http://localhost:8104/health
   - http://localhost:8120/health
   - http://localhost:8112/health
   - http://localhost:8109/health

4. Run validation

```bash
npm run test:integration
```

Next steps
- Execute Prisma migrations for `auth-service`, `user-service`, `project-service`, and `diagram-agent-service`.
- Validate queue worker consumption and job retry behavior under Redis.
- Confirm Prometheus metrics, OpenTelemetry initialization, correlation IDs, and audit logs.
- Add a committed `package-lock.json` for reproducible CI runs.
