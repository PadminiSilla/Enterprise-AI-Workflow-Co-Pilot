# CI/CD

This repository includes a GitHub Actions based CI pipeline that validates the backend, runs smoke tests, and performs docker-compose validation.

Key workflows:
- `.github/workflows/ci.yml` — performs install, lint, typecheck, prisma generate, build, and smoke tests; then builds and validates docker-compose.

Artifacts and logs:
- CI will upload logs for failed jobs as artifacts (see workflow definition).

Secrets required in CI (set in repo settings):
- `OPENAI_API_KEY` (optional, used for runtime workflow execution tests)
- `DATABASE_URL` for Prisma migration validation if run in CI
- `OTEL_EXPORTER_OTLP_ENDPOINT` (optional)

