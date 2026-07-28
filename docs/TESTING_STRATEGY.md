# Testing Strategy

This project includes multiple test tiers:
- Unit tests: fast, run in CI per-service
- Smoke tests: repository-level scaffolding and orchestration checks (see `tests/smoke`)
- Integration tests: workflow execution, queue behavior, and persistence

CI runs smoke tests as part of the `backend-validate` job. Integration tests that require Docker should run in the `docker-validate` job.

Add new tests under the `tests/` directory and wire them into CI as needed.
