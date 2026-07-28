# Tenant Isolation Report

RC-4 assessment date: 2026-06-08

## Result

Status: Partially ready

Enterprise certification posture: tenant isolation is implemented in several core data stores and gateway flows, but enforcement is inconsistent across BFF, runtime, event bus, workspace, and marketplace-adjacent services.

## Evidence Reviewed

- API Gateway validates JWT/API keys, requires `x-tenant-id`, checks tenant membership through tenant-service, then propagates `x-tenant-id`, `x-user-id`, and `x-user-roles` downstream.
- Authorization Service has `TenantBoundaryGuard`, tenant-scoped authorization tables, tenant-indexed audit trails, role assignments, policies, resource ownership, and API tokens.
- BFF resolves tenant context from headers and forwards it into aggregation.
- Event Bus persists `tenant_id`, supports tenant-filtered search/replay, and aggregates by tenant.
- Memory Graph stores memories and relationships by `tenant_id`; Neo4j nodes include tenant attributes and tenant ownership edges.
- Collaboration service contains explicit tenant mismatch checks for room sync.
- Executed test: `corepack pnpm exec vitest run tests/e2e-platform/suites/security-tenancy.e2e.test.ts --config tests/e2e-platform/vitest.e2e.config.ts --reporter=verbose` passed 1/1.

## Validation Matrix

| Area | Finding | Status |
| --- | --- | --- |
| Tenant boundaries | Gateway enforces tenant membership before forwarding. Authorization Service rejects subject/resource tenant mismatch. | Pass with gateway |
| Workspace isolation | `workspace-service` currently returns static `tenant-acme` state and does not enforce auth or tenant headers directly. | Fail |
| API access controls | Gateway applies auth, tenant membership, role checks, rate limiting, and sanitized request bodies. Direct service ports remain exposed in Compose. | Partial |
| BFF tenant propagation | BFF uses `TenantWorkspaceResolver`, but defaults missing tenant to `tenant-acme` and missing user to `anonymous`. | Fail |
| Cross-tenant access attempts | Existing test verifies viewer denial and no tenant leak in denial response. Coverage is narrow. | Partial |
| Event stream isolation | Event persistence is tenant-aware, but `/events`, `/events/:id`, and `/replay/:correlationId` accept optional tenant filters, allowing unsafe service usage if exposed directly. | Partial |
| Memory graph isolation | Repository queries include tenant filters and graph relationships match tenantId. `MemoryController.get` accepts query `tenantId`, so caller-controlled tenant context must be gateway-enforced. | Partial |

## Key Risks

- High: BFF defaults missing tenant to `tenant-acme`, which can convert missing context into data access.
- High: Runtime execution tables lack first-class `tenant_id` columns; tenant may exist only inside serialized state.
- High: Event replay/search allow tenant-optional queries.
- Medium: Docker Compose exposes many internal services directly on localhost.
- Medium: Workspace service is demo/static and not tenant-authenticated.

## Required Remediation

1. Remove BFF tenant/user defaults; reject missing `x-tenant-id` and `x-user-id`.
2. Make tenant filters mandatory in event bus read/replay endpoints.
3. Add `tenant_id` columns and indexes to runtime execution/event tables.
4. Enforce gateway-only access with network policy, service mesh auth, or internal signature verification on every internal service.
5. Replace workspace static state with tenant-scoped persistence and authorization checks.
