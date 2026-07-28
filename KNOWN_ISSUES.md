# Known Issues Report

This file captures runtime problems discovered during the audit and verification pass.

1) Local environment tooling missing in this CI session
- Node.js, npm, and Docker are not available in the current terminal environment used by the agent, preventing automated runtime validation.

2) Invalid package manifest in shared workspace
- `backend/shared/package.json` contained malformed `devDependencies` JSON and would block package installation and workspace build.

3) Root package script duplication
- `package.json` had duplicate `lint` script entries, causing ambiguous npm script resolution and CI tooling instability.

4) CI install logic incompatible with repo state
- `.github/workflows/ci.yml` initially used `npm ci` despite the repository lacking a committed `package-lock.json`.

5) Orchestrator agent readiness gap
- `backend/orchestrator-agent/src/index.ts` lacked a `/health` endpoint, making container readiness and service orchestration harder to validate.

6) Docker Compose service dependency gaps
- `analytics-service` did not explicitly depend on orchestration-engine, project-service, rag-service, or workflow-service, creating a startup race.

7) Docker Compose health diagnostics were incomplete
- Many backend services lacked application-level healthchecks, increasing the chance of false-positive startup success.

8) Integration test service mapping inconsistency
- `tests/integration/workflow-integration.test.ts` was attempting workflow creation on the wrong endpoint and has been corrected.

9) Runtime validation blocked by missing tools
- The current session cannot verify actual Docker startup, Prisma migrations, or live queue/agent processing until Node and Docker are available.

Next steps
- Re-run the full local bring-up after installing Node.js, npm, and Docker.
- Add a minimal `docker-compose.dev.yml` if developer machines need a lighter startup profile.
- Commit a `package-lock.json` once dependency resolution is confirmed.
