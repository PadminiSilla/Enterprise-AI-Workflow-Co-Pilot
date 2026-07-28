# Testing

This folder contains the testing strategy and test suites for the platform.

## Suites

- `integration/` contains service-to-service integration tests for the local Docker Compose stack.
- `e2e-platform/` contains the enterprise end-to-end platform harness, mock orchestration environment, Playwright smoke tests, chaos tests, deployment smoke tests, workflow fixtures, and Kubernetes/CI runners.
- `smoke/` contains lightweight runtime checks for fast validation.
