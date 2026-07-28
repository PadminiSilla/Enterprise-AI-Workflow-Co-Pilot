# Subscription Strategy

## Overview
The platform supports tenant subscription and entitlement management through tenant metadata and workspace plan snapshots. This strategy defines the commercial tiering model and how tenant plans map to operational controls.

## Current Tenant Model
- `backend/tenant-service` maintains tenant metadata for onboarding, feature flags, pricing, and compliance.
- Example tenant tiers:
  - `enterprise` (Regulated Enterprise)
  - `developer` (Sandbox)
- Tenant metadata now includes subscription catalog fields such as `plan`, `pricePerMonthUsd`, `maxRuntimeExecutions`, `memoryQuota`, and `storageQuotaGb`.

## Plan and Entitlement Mapping
- `Regulated Enterprise` plan indicates a fully managed commercial tenant with audit-ready controls, approval workflows, and enterprise governance.
- `Sandbox` or `Developer` tiers are intended for low-risk experimentation with reduced feature scope, lower quotas, and shorter retention.
- Workspace snapshot in `backend/workspace-service/src/index.ts` exposes current plan state and subscription metadata for the billing UI.

## Subscription Controls
- Tenant service provides `/api/v1/tenants` and `/api/v1/tenants/{id}` endpoints for lookup and membership validation.
- Tenant service can validate membership scope via `/api/v1/tenants/{id}/memberships?userId=`.
- Feature gating is driven by tenant feature flags and compliance metadata.

## Commercial Strategy
- Map tenant tiers to consumption and quota policies:
  - Enterprise: higher quotas, strong billing guardrails, approval thresholds, and extended audit retention.
  - Developer/Sandbox: lower quotas, fewer capabilities, and faster onboarding.
- Use tenant metadata to drive invoice attribution, billing export labels, and compliance categorization.

## Next Steps
1. Formalize a subscription catalog with pricing and quota definitions for each tier.
2. Link tenant metadata to runtime governance defaults such as cost ceilings and execution quotas.
3. Add subscription lifecycle events to audit logs for provisioning, upgrades, downgrades, and renewals.
