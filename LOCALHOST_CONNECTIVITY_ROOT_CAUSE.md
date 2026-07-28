# Localhost Connectivity Root Cause

## Incident

The platform reported successful local startup for:

- Frontend: `http://localhost:3000`
- API Gateway: `http://localhost:8080`

Browser access could still fail with `ERR_CONNECTION_REFUSED` because the previous startup checks were point-in-time checks and did not prove that the browser-facing endpoints remained reachable on both `localhost` and `127.0.0.1`.

## Runtime Environment

- Runtime: Native Windows host
- Workspace: `C:\Users\silla\OneDrive\Documents\Enterprise AI Workflow Copilot`
- Docker CLI: installed
- Docker engine: not running or not reachable through Docker Desktop Linux engine
- WSL: present via Docker Desktop default distribution, but the app was not running inside WSL
- Dev Container / remote workspace: no active environment signals found
- Proxy environment: no local `HTTP_PROXY`, `HTTPS_PROXY`, `ALL_PROXY`, or `NO_PROXY` overrides detected

## Root Cause

There were three related defects:

1. The API gateway and fallback frontend preview used Node's default listen behavior. On Windows, that can make localhost behavior depend on IPv4/IPv6 selection by the client.
2. The frontend root path returned `307` because `/` redirected to `/dashboard`, so a strict `http://localhost:3000` startup proof could not return `200`.
3. A stale generated Next.js `.next` cache caused Next dev startup to crash with `EINVAL: invalid argument, readlink ... middleware-manifest.json`. The previous startup script did not perform a 60-second stability check, so short-lived success could be mistaken for a durable startup.

## Permanent Fix

- Bind local API gateway and static preview explicitly to `0.0.0.0`.
- Run Next dev with `--hostname 0.0.0.0`.
- Remove stale generated `.next` runtime cache before launching Next dev.
- Serve the dashboard directly from `/` so `http://localhost:3000` returns `200`.
- Capture stdout/stderr for managed startup children under `test-results/runtime`.
- Add `scripts/startup-validation.js`, which verifies:
  - runtime environment signals
  - localhost DNS resolution
  - listener ownership for ports `3000` and `8080`
  - process stability over 60 seconds
  - `http://localhost:3000`
  - `http://127.0.0.1:3000`
  - `http://localhost:8080/health`
  - `http://127.0.0.1:8080/health`

## Verification

Final startup validation passed:

- `http://localhost:3000` -> `200`
- `http://127.0.0.1:3000` -> `200`
- `http://localhost:8080/health` -> `200`
- `http://127.0.0.1:8080/health` -> `200`

Final listener proof:

- `0.0.0.0:3000` listening
- `0.0.0.0:8080` listening

Browser proof:

- Headless Chromium loaded `http://localhost:3000/`
- Response status: `200`
- Page title: `Enterprise AI Workflow Copilot`
- App content was visible

The latest machine-readable validation report is written to:

- `docs/reports/startup-validation.json`
