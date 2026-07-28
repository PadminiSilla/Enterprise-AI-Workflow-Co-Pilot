# Frontend Recovery Steps

## Start

From the repository root:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\start-frontend-dev.ps1
```

Keep that terminal open. The launcher runs Next.js in the foreground so termination is visible.

## Verify

Confirm the process and listener:

```powershell
Get-Process | Where-Object ProcessName -eq "node"
Get-NetTCPConnection -LocalPort 3000 -State Listen
```

Confirm both local address paths:

```powershell
Invoke-WebRequest http://localhost:3000/dashboard -UseBasicParsing
Invoke-WebRequest http://127.0.0.1:3000/dashboard -UseBasicParsing
```

Expected result: HTTP `200` and page title `Enterprise Console | Dashboard`.

## If Startup Fails

1. Run `corepack pnpm --filter enterprise-console list --depth 0`.
2. Run `corepack pnpm install --offline --frozen-lockfile --lockfile=false`.
3. Run the launcher in the foreground and capture its first error.
4. Confirm Node is within the root `package.json` engine range: `>=20.12.0 <23`.
5. Do not use root `pnpm run dev`; that script does not exist.
6. Do not depend on globally installed `pnpm`; use `corepack pnpm`.

The launcher automatically clears the generated `.next` directory to prevent recurrence of the OneDrive `readlink` crash.
