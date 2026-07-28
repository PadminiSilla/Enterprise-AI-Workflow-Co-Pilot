# Enterprise Platform Audit

## Executive Summary

Audit date: 2026-06-30.

Final recommendation: **Ready With Major Fixes**.

Evidence used:

* Build: `corepack pnpm run build` passed; `corepack pnpm --filter enterprise-console run build` passed and generated 53 app routes.
* Lint: `corepack pnpm run lint` failed in `frontend/apps/enterprise-console/next-env.d.ts:3`.
* TypeScript: `corepack pnpm run typecheck` passed.
* Smoke: `corepack pnpm run test:smoke` passed, but only verified 23 scaffold files.
* Browser/runtime: `audit-results/enterprise-quality-gate/results.json`, generated `2026-06-30T17:14:57.147Z`.
* Screenshots: `audit-results/enterprise-quality-gate/screenshots/`.
* Prior routing regression evidence: `POST_FIX_VERIFICATION.md` and `verification-results/post-fix/results.json`.

Direct route access is materially better than the prior post-fix artifact: 17 sampled direct routes returned HTTP 200 and rendered expected content. The platform is not production-ready because lint fails, hydration errors are present, sidebar route transitions still fail in runtime automation, local API/BFF services are missing or misconfigured in the browser run, and several enterprise workflows are simulated through fallback data rather than verified backend state.

## Critical Defects

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| C-01 | Runtime navigation | Critical | Browser automation clicked sidebar links from `/dashboard`; 6 of 7 did not reach the target path: `/workflows/studio`, `/runtime`, `/observability`, `/copilot`, `/marketplace`, `/billing`. Evidence: `audit-results/enterprise-quality-gate/results.json` `navigation`; screenshots `nav-*.png`. | Fix client route transition behavior and add Playwright assertions for URL changes, active menu state, and page ownership. |
| C-02 | React hydration | Critical | Browser console captured hydration errors on `/approvals`, `/settings`, `/traces`, and `/events`; one mismatch showed locale-formatted dates differing between server and client. Evidence: `audit-results/enterprise-quality-gate/results.json` `console.errors`; source uses `toLocaleString()`/`toLocaleTimeString()` in several client/server-rendered paths. | Replace locale-sensitive SSR text with deterministic formatting or render after hydration; add hydration-error gating to CI. |

## High Severity Issues

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| H-01 | Quality gate | High | `corepack pnpm run lint` failed: `frontend/apps/enterprise-console/next-env.d.ts:3` violates `@typescript-eslint/triple-slash-reference`. | Exclude generated Next files from lint or align ESLint config with Next-generated route typings. |
| H-02 | Runtime APIs | High | Browser audit recorded 75 failed/error network entries, including `/api/v1/users/me` 404, `/api/v1/settings` 404, `/api/v1/analytics` 404, and aborted `/api/v1/platform/runtime` and `/api/v1/platform/snapshot`. | Run required backend services for production verification; add API health gating and remove silent demo fallback from production builds. |
| H-03 | Realtime | High | Console warning: WebSocket connection to `ws://localhost:3001/realtime/ws` failed. Source: `frontend/apps/enterprise-console/app/lib/realtime.ts:13-14`; BFF URL fallback in `services/bff-api.ts:59-67`. | Configure a working realtime endpoint or disable realtime shell initialization until a valid endpoint is available. |
| H-04 | Security posture | High | Frontend stores bearer tokens in `localStorage` and reads them for API headers. Source: `app/lib/api.ts:11-17`, `213-218`; `AuthProvider.tsx:39-48`. | Move production auth to secure, HttpOnly, SameSite cookies or a hardened token strategy with XSS protections and rotation. |
| H-05 | Marketplace integrity | High | Marketplace import/deploy catches API failures and returns successful fallback objects. Source: `features/marketplace/services/marketplace-service.ts:118-130`. | Never report install/deploy success when backend mutation fails; surface errors and persist auditable state. |

## Medium Issues

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| M-01 | Environment | Medium | All PNPM validation commands warn: repo wants Node `>=20.12.0 <23`; current runtime is Node `v24.16.0`. | Pin CI/local verification to the declared Node range. |
| M-02 | Sidebar IA | Medium | Sidebar contains duplicate `/agents` entries at `Sidebar.tsx:48` and `Sidebar.tsx:73`; 42 links were present in prior verification. | Rationalize navigation groups, remove duplicate links, and add grouping/overflow behavior. |
| M-03 | Workflow Studio | Medium | `/workflows/studio` renders `UnifiedPlatformView view="workflow-studio"` (`page.tsx:1-4`) and only shows `WorkflowGraph` at `UnifiedPlatformView.tsx:385`; create/edit/save/delete/execute are not present there. Builder capabilities exist separately in `VisualWorkflowBuilder.tsx`. | Route Workflow Studio to the actual builder or split read-only runtime graph from authoring workflows. |
| M-04 | Workflow authoring | Medium | Builder `Save` and `Run` buttons have no handlers at `VisualWorkflowBuilder.tsx:172-177`; `Recommend agents` has no handler at `278-280`. | Implement persistence, execution, validation, and visible success/error states. |
| M-05 | Auth/RBAC UX | Medium | Sidebar shows role-gated items if no user roles are loaded because `if (!item.roles || !user?.roles?.length) return true` at `Sidebar.tsx:81-83`. | Default to least privilege when auth is unknown; show unauthenticated/demo state explicitly. |

## Low Issues

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| L-01 | Development console | Low | React DevTools development suggestion appeared 29 times in audit console logs. | Ignore for dev; validate production logs separately. |
| L-02 | Next warning | Low | Next build warned that the Next.js ESLint plugin was not detected. | Adopt Next's recommended ESLint config for app-router projects. |
| L-03 | Browser behavior | Low | Next warned about `scroll-behavior: smooth` on `<html>`. | Add `data-scroll-behavior="smooth"` or remove global smooth scrolling. |

## UX Findings

Verified:

* Dashboard, Workflow Studio, Runtime, Observability, Copilot, Analytics, Marketplace, Billing, Settings, Executions, Events, Traces, Memory, Approvals, and Login rendered top-level expected text with HTTP 200.
* Responsive dashboard snapshots passed at desktop, tablet, and mobile in `audit-results/enterprise-quality-gate/screenshots/responsive-*.png`.

Defects:

* Sidebar clicks are unreliable from `/dashboard`, blocking normal user journeys.
* Information density is high; the sidebar exposes too many links without clear grouping.
* Workflow Studio is read-only in the audited route, despite enterprise authoring expectations.

## Performance Findings

Verified:

* Production Next build succeeded.
* First-load JS reported by Next build ranged from 103 kB shared to large route payloads such as `/executions` at 229 kB and `/analytics/runtime` at 224 kB.

Runtime evidence:

* Dev-server route timings in `audit-results/enterprise-quality-gate/results.json`: `/analytics` took 45,298 ms on first audit visit, `/executions` 11,514 ms, `/marketplace` 10,929 ms, `/traces` 10,928 ms. These include dev compilation and are not production Core Web Vitals.

Recommendation:

* Run Lighthouse against `next start` after production build and backend services are live; use the current timings only as dev-environment smoke evidence.

## Security Findings

Verified defects:

* Browser-side token storage in `localStorage`.
* API mutation fallbacks can report success without backend confirmation.
* Unauthenticated sidebar defaults expose role-gated UI affordances.

Verified positives:

* Backend evidence includes authorization middleware, CSRF route in auth service, and log redaction patterns, but these were not fully exercised in the browser run.

## Accessibility Findings

Verified:

* Dashboard has `main`, `nav`, and `aside` landmarks.
* Three `Tab` presses reached the Observability link.
* Audit found `0` unlabeled controls on the sampled dashboard state.

Defects:

* No skip link was present (`skipLinks: 0`).
* Focus trapping was not verified for modals because no modal workflow was successfully exercised.

## Architecture Risks

* Shell ownership is now singular: `.app-shell` count was `1`.
* Production data readiness is weak because multiple frontend services silently fall back to static/sample data.
* App routing and feature ownership are blurred: Workflow Studio points at `UnifiedPlatformView`, while the real builder is a separate route/component.
* Browser state, auth, tenant, and copilot sessions are spread across `localStorage` and Zustand persistence.

## Technical Debt

* Generated Next files are included in lint.
* Duplicate sidebar entries and large flat navigation array.
* Several source files use locale-sensitive rendering that can trigger hydration mismatch.
* Dist artifacts are present under backend service folders and appear in search/audit scope.

## Missing Enterprise Features

Verified missing or unproven:

* End-to-end login could not be verified because `/api/v1/auth/login` was not available through the running frontend.
* Workflow save/run/delete were not verified; audited source shows Save/Run buttons without handlers in the visual builder.
* Marketplace install/deploy persistence was not verified; source returns success fallback on failure.
* Billing invoices and real usage ledger were not verified; Billing derives usage from platform snapshot in `BillingDashboard.tsx`.
* Operational realtime channel failed in browser runtime.

## Production Readiness Score

* Architecture: 6/10 - strong monorepo/service intent, but feature ownership and fallback data reduce confidence.
* UX: 6/10 - broad coverage and responsive dashboard, but navigation failures are severe.
* Performance: 6/10 - Next build passes; route bundles are acceptable-to-moderate, but Lighthouse/Core Web Vitals are missing.
* Security: 5/10 - backend security primitives exist, but browser token storage and fallback success behavior are not production-grade.
* Accessibility: 6/10 - basic landmarks and labels present; skip link and full WCAG testing missing.
* Reliability: 4/10 - hydration errors, failed APIs, failed WebSocket, and failed sidebar transitions.
* Maintainability: 6/10 - TypeScript passes, but lint fails and navigation/features are duplicated.
* Scalability: 6/10 - architecture suggests scalable services; browser run did not validate them live.
* Operational Readiness: 4/10 - missing backend services and realtime failure block production acceptance.

Overall score: **5.4/10**.

## Final Recommendation

**Ready With Major Fixes**
