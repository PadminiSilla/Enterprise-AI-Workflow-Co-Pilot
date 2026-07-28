# RC-2 Risk Register

Date: 2026-06-03

| ID | Risk | Severity | Status | Mitigation |
| --- | --- | --- | --- | --- |
| R1 | Docker Desktop proxy/TLS causes npm/pnpm registry retries | High | Partially mitigated | Added cached `pnpm fetch`, offline filtered install, lower pnpm concurrency, and retry controls |
| R2 | Full Compose BuildKit bake fails in Docker Desktop | High | Open | Use serial single-service builds or run full build on a release runner with stable BuildKit |
| R3 | Docker Desktop memory limited to 3.651 GiB for large compose graph | High | Open | Increase Docker Desktop memory before full compose build/up |
| R4 | OneDrive workspace interferes with context hashing/build IO | Medium | Open | Keep `.dockerignore` tight; prefer non-OneDrive clone for release builds |
| R5 | Build cache is large and may affect future builds | Medium | Open | Prune after evidence capture if release runner storage becomes constrained |
| R6 | Prisma OpenSSL warning remains in slim image | Medium | Open | Install OpenSSL in the base image or move to a base image with detectable OpenSSL |
| R7 | Full compose graph not yet proven | High | Open | Complete serial image builds, then run `docker compose up` and capture health matrix |
| R8 | Enterprise Console image not proven in compose | Medium | Open | Dockerfile recovered; container runtime proof still pending full compose/preview |
| R9 | Deployed-stack Golden Path proof missing | High | Open | Execute Copilot -> Workflow Studio -> Runtime -> Event Bus -> Memory -> Planning -> Observability against live endpoints |
| R10 | Kubernetes install proof missing | High | Open | Configure cluster context, fix overlong Helm names, then run Helm install and smoke tests |
| R11 | Preview deployment proof missing | High | Open | Provision preview target and validate UI, APIs, and Golden Path |
| R12 | Runtime dependency compatibility drift | Medium | Mitigated | Fastify JWT compatibility was previously corrected |
