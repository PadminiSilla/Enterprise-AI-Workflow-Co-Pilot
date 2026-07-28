# RC-1 Windows Setup Guide

Updated: 2026-05-31

## Goal

Prepare a Windows workstation or self-hosted runner so RC-1 can reach a target score of at least `80/100`.

## Supported Baseline

- Node.js `20.x` or `22.x`
- pnpm `11.5.0` through Corepack
- Docker Desktop with Docker Compose
- Helm
- kubectl
- Git
- OpenSSL
- Trusted enterprise root CA when TLS interception is present

## Automated Setup

Validate only:

```powershell
.\scripts\setup-rc1-windows.ps1 -ValidateOnly
```

Install tools with `winget`, configure Node to use the Windows trust store, and validate:

```powershell
.\scripts\setup-rc1-windows.ps1 -InstallTools -ConfigureCertificates
```

Restart PowerShell after installing tools. Start Docker Desktop before running deployment or E2E validation.

## Manual Install Commands

```powershell
winget install Schniz.fnm
fnm install 22
fnm use 22
fnm default 22
winget install Docker.DockerDesktop
winget install Helm.Helm
winget install Kubernetes.kubectl
winget install Git.Git
winget install FireDaemon.OpenSSL
corepack enable
corepack prepare pnpm@11.5.0 --activate
```

## TLS Certificate Remediation

```powershell
[Environment]::SetEnvironmentVariable("NODE_OPTIONS", "--use-system-ca", "User")
$env:NODE_OPTIONS="--use-system-ca"
corepack pnpm config set strict-ssl true
corepack pnpm config set registry https://registry.npmjs.org/
```

If an enterprise proxy performs TLS interception, import the enterprise root CA into Windows Trusted Root Certification Authorities. Do not disable strict SSL.

## Verification

```powershell
corepack pnpm run rc1:env
corepack pnpm install --frozen-lockfile
corepack pnpm run rc1:validate
corepack pnpm run rc1:report
```
