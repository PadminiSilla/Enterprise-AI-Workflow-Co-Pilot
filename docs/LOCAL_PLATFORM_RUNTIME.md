# Local Platform Runtime

Use this when you need to see and explore the platform in a browser.

## Start

```powershell
npm.cmd run platform:start
```

The command validates the environment, starts local infrastructure when Docker is available, starts the local API gateway, starts the frontend shell, waits for readiness, opens the frontend, and prints URLs.

For a fast UI-only run that avoids Docker and dependency install:

```powershell
npm.cmd run platform:start:ui
```

## URLs

| Surface | URL |
| --- | --- |
| Frontend | `http://localhost:3000` |
| Platform hostname | `http://platform.local` |
| Copilot hostname | `http://copilot.local` |
| Marketplace hostname | `http://marketplace.local` |
| Observability hostname | `http://observability.local` |
| API gateway | `http://localhost:8080` |
| Grafana | `http://localhost:3001` |
| Prometheus | `http://localhost:9090` |
| MinIO console | `http://localhost:9001` |

## Hostnames

Print host entries:

```powershell
powershell -ExecutionPolicy Bypass -File infra/local/hosts.ps1
```

Apply host entries from an elevated PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File infra/local/hosts.ps1 -Apply
```

## HTTPS

Caddy local TLS:

```powershell
npm.cmd run platform:start:proxy
```

mkcert option:

```powershell
winget install FiloSottile.mkcert
mkcert -install
mkcert platform.local copilot.local marketplace.local observability.local api.platform.local localhost 127.0.0.1
```

## Current Install Fallback

Because dependency installation is still timing out in this workspace, `platform:start` can fall back to a no-dependency static platform preview. When `node_modules` exists, the same command starts the Next.js enterprise console.
