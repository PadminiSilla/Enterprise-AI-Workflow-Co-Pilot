# Frontend Startup Failure Report

## Incident Summary

- Investigated: `2026-06-04`
- Symptom: `ERR_CONNECTION_REFUSED` at `http://localhost:3000/dashboard`
- Initial process state: no Node.js or Next.js process running
- Initial listener state: no process bound to port `3000`
- Current status: recovered and stable

## Findings

1. `scripts/start-frontend-dev.ps1` invoked `corepack pnpm run dev` from the repository root.
2. The root `package.json` has no `dev` script, so the launcher exited in about four seconds with:

   ```text
   [ERR_PNPM_NO_SCRIPT] Missing script: dev
   ```

3. Testing the existing root `dev:console` script exposed another startup blocker because it invokes bare `pnpm`, which is not installed on `PATH`:

   ```text
   'pnpm' is not recognized as an internal or external command
   ```

4. The package installation is complete. `enterprise-console` resolves 22 direct dependencies, including Next.js `15.5.18`, and an offline frozen-lockfile install reported all 38 workspace projects up to date.
5. No frontend environment variable is required for `/dashboard`. Optional `NEXT_PUBLIC_*` integration values use defaults or fallbacks.
6. Historical crash evidence showed a stale OneDrive-backed `.next` cache causing:

   ```text
   EINVAL: invalid argument, readlink ...\.next\server\middleware-manifest.json
   ```

## Repair

Updated `scripts/start-frontend-dev.ps1` to:

- resolve and enter the repository root;
- activate the supported Node.js 22 runtime through fnm;
- clear the generated `.next` cache before startup;
- invoke `corepack pnpm --filter enterprise-console run dev` directly.

## Recovery Proof

- Launcher PID: `18576`
- Next.js listener PID: `14144`
- Listener: `0.0.0.0:3000`
- Next.js ready time: `11.8s`
- `http://localhost:3000/dashboard`: `200`
- `http://127.0.0.1:3000/dashboard`: `200`
- Page title: `Enterprise Console | Dashboard`
- Stability check: process and listener remained healthy after an additional 60 seconds
- Browser screenshot: `test-results/runtime/frontend-dashboard-recovery.png`
- Startup log: `test-results/runtime/frontend-recovery-20260604-215705.stdout.log`
- Crash/stderr log: `test-results/runtime/frontend-recovery-20260604-215705.stderr.log`

The screenshot visibly confirms the Enterprise Platform Dashboard rendered successfully.
