# Windows npm TLS Remediation

Updated: 2026-05-31

## Symptoms

- `UNABLE_TO_VERIFY_LEAF_SIGNATURE`
- `SELF_SIGNED_CERT_IN_CHAIN`
- `Error when performing the request to https://registry.npmjs.org`
- Corepack or pnpm hangs or fails behind enterprise TLS interception
- PowerShell blocks `npm.ps1`

## Required Baseline

Use Node `20.x` or `22.x`; this repo declares `>=20.12.0 <23`.

```powershell
node --version
corepack enable
corepack pnpm --version
```

Use the Windows certificate store for Node:

```powershell
$env:NODE_OPTIONS="--use-system-ca"
corepack pnpm config set strict-ssl true
corepack pnpm config set registry https://registry.npmjs.org/
```

For a persistent user-level setting:

```powershell
[Environment]::SetEnvironmentVariable("NODE_OPTIONS", "--use-system-ca", "User")
```

If your enterprise proxy uses a private CA, import that CA into Windows Trusted Root Certification Authorities. Keep SSL verification enabled; do not use `strict-ssl=false`.

## PowerShell Execution Policy

If PowerShell blocks `npm.ps1` or `pnpm.ps1`, use `.cmd` shims or allow signed scripts for the current user:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## Native Build Prerequisites

Install these before running workspace builds on Windows:

- Python 3.11 or newer on PATH
- Visual Studio Build Tools with Desktop development with C++
- Windows SDK
- Docker Desktop if running Testcontainers, local platform services, or preview validation
- Helm if running deploy validation

## Verification

```powershell
$env:NODE_OPTIONS="--use-system-ca"
corepack pnpm install --frozen-lockfile
corepack pnpm run repo:verify
```
