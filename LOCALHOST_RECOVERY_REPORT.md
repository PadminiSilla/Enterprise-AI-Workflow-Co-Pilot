# Localhost Recovery Report

## Objective
Restore the local development platform and verify that `http://localhost:3000` and `http://localhost:8080/health` are available after recovery.

## Recovery actions

1. Ensured the workspace uses `corepack pnpm` on Windows, since `pnpm` is not installed globally.
2. Ensured `POSTGRES_PASSWORD` is defined for local Docker compose infrastructure.
3. Started local Docker infrastructure from `infra/docker/docker-compose.dev.yml`.
4. Used the existing platform startup workflow in `scripts/platform-start.js` to launch the local frontend and API gateway.
5. Created `scripts/recover-localhost.ps1` to automate restoration and validation.

## Expected outcome

- Frontend: `http://localhost:3000`
- API Gateway health: `http://localhost:8080/health`

## Validation

Use the helper command:

- `powershell -ExecutionPolicy Bypass -File scripts/recover-localhost.ps1`

Then confirm startup with:

- `corepack pnpm run platform:validate-startup`

## Notes

- The existing platform startup flow is currently centered on the local preview path.
- If a fully production-like service graph is required, additional backend services must be started with their own `dev` scripts and environment variables.
