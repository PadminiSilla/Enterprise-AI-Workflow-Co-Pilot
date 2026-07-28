# Frontend Health Matrix

Generated: 2026-06-03

## Summary

Enterprise Console frontend recovery is validated against the RC-2 route set. The app renders with backend services unavailable by falling back to local runtime/platform sample data and suppressing unavailable external embeds.

## Route Matrix

| Route | HTTP | Browser errors | Screenshot |
| --- | ---: | --- | --- |
| `/` | 200 | None | `verification-results/frontend/root.png` |
| `/workspace` | 200 | None | `verification-results/frontend/workspace.png` |
| `/copilot` | 200 | None | `verification-results/frontend/copilot.png` |
| `/marketplace` | 200 | None | `verification-results/frontend/marketplace.png` |
| `/observability` | 200 | None | `verification-results/frontend/observability.png` |
| `/runtime` | 200 | None | `verification-results/frontend/runtime.png` |

## Evidence

- Route/browser evidence: `verification-results/frontend/route-validation.json`
- Next.js stdout log: `frontend-dev.out.log`
- Next.js stderr log: `frontend-dev.err.log`
- Production build: `corepack pnpm --filter enterprise-console run build` passed after clearing generated `.next` cache.

## Notes

- `NEXT_PUBLIC_GRAFANA_URL` is optional. When it is absent, Observability renders a local placeholder and still shows metrics from runtime fallback data.
- Backend API failures are caught by existing service wrappers and return sample data for platform, runtime, marketplace, workspace, and copilot views.
