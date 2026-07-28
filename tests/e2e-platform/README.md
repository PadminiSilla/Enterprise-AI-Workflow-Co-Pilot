# End-to-End Integration and Testing Platform

This directory contains the production-grade validation framework for the Enterprise AI Operating Infrastructure. It covers API workflows, realtime channels, orchestration flows, marketplace flows, observability, AI runtime integration points, deployment smoke tests, and resilience scenarios.

## Test Lanes

- `npm run test:e2e:mock` starts deterministic in-process mocks and runs fast platform contract tests.
- `npm run test:e2e:platform` runs the same Vitest suites against URLs supplied by `E2E_*` environment variables or localhost defaults.
- `npm run test:e2e` runs Playwright browser and API smoke tests.
- `npm run test:deploy:smoke` validates deployed service health and routing.
- `npm run test:chaos` validates retry, failover, and recovery contracts.

## Runtime Modes

- `mock`: Uses `MockOrchestrationEnvironment` for deterministic CI and local development.
- `compose`: Uses `infra/docker/docker-compose.e2e.yml` to boot the platform plus mock AI and observability endpoints.
- `kubernetes`: Uses `infra/k8s/test-runners/e2e-test-runner.yaml` to run tests inside a cluster.

## Coverage Map

- Workflow execution tests: `suites/workflow-execution.e2e.test.ts`
- Copilot interaction and streaming tests: `suites/copilot-streaming.e2e.test.ts`
- Marketplace publishing/import tests: `suites/marketplace.e2e.test.ts`
- Collaboration synchronization tests: `suites/realtime-collaboration.e2e.test.ts`
- Event bus integration and runtime replay tests: `suites/event-bus-replay.e2e.test.ts`
- RBAC and tenant isolation tests: `suites/security-tenancy.e2e.test.ts`
- AI memory retrieval tests: `suites/ai-memory.e2e.test.ts`
- Distributed trace validation: `suites/observability.e2e.test.ts`
- Autoscaling and orchestration smoke tests: `deployment/deployment-smoke.test.ts`
- Failover, retry, and chaos recovery tests: `chaos/chaos-recovery.test.ts`

Reports are written under `tests/reports`.
