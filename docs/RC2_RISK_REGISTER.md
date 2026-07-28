# RC-2 Risk Register

Generated: 2026-06-02

| ID | Risk | Severity | Status | Mitigation |
| --- | --- | --- | --- | --- |
| RC2-R1 | Docker builds from the current workspace hang after Docker Desktop starts successfully. | Critical | Open | Retry on a clean non-OneDrive workspace or CI runner; collect BuildKit diagnostics; run `docker compose build --progress=plain`. |
| RC2-R2 | Live API Gateway health is unproven. | Critical | Open | Complete image build and compose startup, then query `http://localhost:8080/health`. |
| RC2-R3 | Enterprise Console health is unproven. | High | Open | Build/start console image and query `http://localhost:3000`. |
| RC2-R4 | Golden Path is not validated against deployed services. | Critical | Open | Run `corepack pnpm run demo:golden-path:verify` after API Gateway is healthy. |
| RC2-R5 | Integration suite is not validated against live services. | Critical | Open | Run integration and e2e suites with live service URLs after compose startup. |
| RC2-R6 | Kubernetes deployment is not proven. | Critical | Open | Build/push images, run Helm install/upgrade, and capture rollout status. |
| RC2-R7 | Preview deployment is not proven. | High | Open | Execute preview deployment flow after image build/push succeeds. |
| RC2-R8 | Local host Node is outside repo engine range during one validation command. | Medium | Open | Use Node 22 for local release validation. |
| RC2-R9 | Docker build needed a local TLS-chain workaround for Corepack pnpm bootstrap. | Medium | Open | Install trusted corporate/root CA in Docker build environment or configure Docker/Node CA trust. |
