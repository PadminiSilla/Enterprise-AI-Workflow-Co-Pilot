# Security Review

## Executive Summary

The backend contains real security primitives: auth service routes, CSRF token route, authorization service routes guarded by authentication, shared authorization helpers, and logger redaction. The browser-delivered product is not production-ready because access tokens are stored in `localStorage`, role-gated UI defaults open when auth state is empty, and marketplace/backend mutation failures can be reported as successful fallback results.

## Critical Defects

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| S-C-01 | Auth token storage | Critical | `app/lib/api.ts:11-17` reads `accessToken` from `localStorage`; `app/lib/api.ts:213-218` writes it; `AuthProvider.tsx:39-48` stores token after login. | Use HttpOnly, Secure, SameSite cookies or another hardened strategy; add XSS threat model and token rotation. |

## High Severity Issues

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| S-H-01 | RBAC UI exposure | High | Sidebar returns role-gated items when no user roles exist: `Sidebar.tsx:81-83`. | Default to no privileged links until auth and roles are resolved. |
| S-H-02 | Mutation integrity | High | Marketplace import/deploy returns success fallback when backend call fails: `marketplace-service.ts:118-130`. | Fail closed for install/deploy/publish and persist auditable backend state. |
| S-H-03 | Header trust | High | BFF requests send `x-user-id` and `x-user-roles` from browser storage/defaults in `services/bff-api.ts:73-81`. | Do not trust user/role headers from browser clients; derive identity server-side from validated token/session. |

## Medium Issues

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| S-M-01 | Missing backend in runtime | Medium | `/api/v1/users/me` returned 404 in browser audit; unauthenticated paths still render application shell. | Require auth service availability for production console startup. |
| S-M-02 | CSP verification | Medium | Backend OpenAPI plugins use `staticCSP`, but app-level Next CSP headers were not verified. | Add response-header checks for CSP, HSTS, X-Frame-Options/frame-ancestors, and Referrer-Policy. |
| S-M-03 | Secrets handling | Medium | Logs/search show backend logger redaction in selected services, but no fresh secrets scan was run. | Add automated secret scanning and artifact scan to CI. |

## Low Issues

| ID | Module | Severity | Evidence | Recommendation |
| --- | --- | --- | --- | --- |
| S-L-01 | Console detail | Low | Browser console exposes API paths and failed resource details during local run. | Ensure production logging is quiet and user-safe. |

## UX Findings

Security-sensitive UI affordances are visible before auth state is confirmed, which can mislead users and auditors.

## Performance Findings

Failed auth/user calls add unnecessary network churn and can delay stable page state.

## Security Findings

Verified positives:

* Authorization service routes use `onRequest: [app.authenticate]` in `backend/authorization-service/src/routes/authorizationRoutes.ts`.
* Auth service exposes CSRF token route in `backend/auth-service/src/routes/auth.ts`.
* Backend loggers redact authorization/token fields in multiple services.

Verified defects:

* Browser token storage.
* Browser-supplied role/user headers.
* Success fallbacks for marketplace mutations.

Inferred risk:

* XSS impact is elevated because tokens live in `localStorage`. This is an inference from the storage mechanism, not a verified exploit.

## Accessibility Findings

No security-specific accessibility blocker found.

## Architecture Risks

Security boundaries are split between backend services and browser fallbacks. Production must clearly disable/demo-label fallback data and fail closed for protected mutations.

## Technical Debt

Security behavior is inconsistent across frontend service clients: `lib/api.ts`, `services/bff-api.ts`, `services/platform-api.ts`, `services/observability-api.ts`, and marketplace/copilot services each manage auth headers.

## Missing Enterprise Features

* Verified SSO/OIDC login journey.
* Session expiry/refresh testing.
* CSRF enforcement test for mutating endpoints.
* Tenant isolation browser/API test.
* CSP/HSTS/header verification.
* Secret scanning report from current tree.

## Production Readiness Score

* Architecture: 6/10 - backend services have security primitives.
* UX: 5/10 - unauthorized affordances visible.
* Performance: 6/10 - security failures add network noise.
* Security: 4/10 - token storage and fail-open fallbacks block production.
* Accessibility: 6/10 - no direct blocker, not deeply tested.
* Reliability: 4/10 - auth endpoint unavailable in audit run.
* Maintainability: 5/10 - duplicated client auth handling.
* Scalability: 6/10 - service model is scalable, but security verification incomplete.
* Operational Readiness: 4/10 - missing security gates.

Overall score: **5.1/10**.

## Final Recommendation

**Ready With Major Fixes**
