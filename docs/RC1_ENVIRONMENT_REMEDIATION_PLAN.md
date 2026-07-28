# RC-1 Environment Remediation Plan

Generated: 2026-05-31T12:28:50.564Z

## Target

Achieve RC-1 score >= 80 on a clean machine by removing environment blockers before running the full RC-1 validation suite.

## Current Environment Score

100/100

## Prerequisite Matrix

| Check | Status | Evidence | Remediation |
| --- | --- | --- | --- |
| Node.js version | passed | v22.22.3 | Install Node 20 LTS or 22 LTS. Repo requires >=20.12.0 <23.<br>winget install OpenJS.NodeJS.LTS |
| pnpm version | passed | 11.5.0 | Enable Corepack and activate pnpm 11.5.0.<br>corepack enable<br>corepack prepare pnpm@11.5.0 --activate |
| Docker engine | passed | Docker version 29.4.3, build 055a478 | Install Docker Desktop and start it before RC-1 validation.<br>winget install Docker.DockerDesktop |
| Docker Compose | passed | Docker Compose version v5.1.3 | Use Docker Desktop or Docker Engine with the compose plugin.<br>Docker Compose ships with Docker Desktop. Restart PowerShell after Docker Desktop starts. |
| Helm | passed | v4.2.0+g0646808 | Install Helm and ensure helm is on PATH.<br>winget install Helm.Helm |
| kubectl | passed | Client Version: v1.36.1<br>Kustomize Version: v5.8.1 | Install kubectl and configure access to the preview cluster.<br>winget install Kubernetes.kubectl |
| Git | passed | git version 2.54.0.windows.1 | Install Git and ensure git is on PATH.<br>winget install Git.Git |
| OpenSSL | passed | OpenSSL 4.0.0 14 Apr 2026 (Library: OpenSSL 4.0.0 14 Apr 2026) | Install OpenSSL and OS CA certificates.<br>winget install FireDaemon.OpenSSL |
| TLS certificate trust | passed | HTTP 200 | Trust the enterprise root CA at the OS level and run Node with --use-system-ca on Windows.<br>$env:NODE_OPTIONS="--use-system-ca"<br>Import enterprise root CA into Windows Trusted Root Certification Authorities<br>corepack pnpm config set strict-ssl true |

## Rerun Workflow

```powershell
corepack pnpm run rc1:env
corepack pnpm install --frozen-lockfile
corepack pnpm run rc1:validate
corepack pnpm run rc1:report
```

## Pass Criteria

- Node.js is 20.x or 22.x.
- pnpm resolves to 11.5.0 through Corepack.
- Docker, Docker Compose, Helm, kubectl, Git, and OpenSSL are available on PATH.
- TLS validation succeeds without disabling strict SSL.
- Full RC-1 validation reaches at least 80/100, with no required environment failures.
