# RC4 Go / No-Go Decision

RC-4 assessment date: 2026-06-08

## Decision

Enterprise Pilot: Go with restrictions

Enterprise Production: No-Go

## Rationale

The platform can support a controlled pilot because core security building blocks exist and targeted tenancy/RBAC tests pass. It cannot be certified for enterprise production because high-risk gaps remain in runtime tenant enforcement, BFF header trust, event replay tenant filtering, production secret hygiene, and marketplace governance.

## Pilot Restrictions

- Use non-regulated pilot data only.
- Keep internal services private behind gateway/BFF.
- Disable or manually approve marketplace publishing/imports.
- Use externally managed secrets only.
- Run expanded security tests before onboarding additional tenants.

## Production Exit Criteria

1. Canonical RBAC role matrix implemented and tested.
2. Tenant isolation enforced in BFF, runtime, event bus, memory, workspace, and marketplace paths.
3. Production secret fallbacks removed.
4. Runtime approval, replay, rollback, cost, and execution controls enforced.
5. Security test suite covers privilege escalation, JWT tampering, API abuse, and tenant escape attempts.
