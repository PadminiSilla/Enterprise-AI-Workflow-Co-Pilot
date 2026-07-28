# Customer Operations Guide

## Purpose
This guide describes the operational processes and support handoffs required to deliver commercial billing and tenant operations for the platform.

## Operational Responsibilities
- Validate tenant identity on every workflow request using `x-tenant-id`.
- Monitor billing and runtime metrics through the enterprise console and `/metrics` endpoint.
- Respond to `COST_CEILING_EXCEEDED`, `EXECUTION_QUOTA_EXCEEDED`, and memory storage quota exceedance failures with tenant support and remediation guidance.
- Coordinate plan and tier changes through tenant provisioning and workspace service metadata.

## Monitoring and Incident Response
1. Monitor daily spend and projection metrics:
   - `Spend today`
   - `Projected monthly`
   - `Active runs`
   - `Success rate`
2. Watch for governance alerts such as spend anomalies and approval threshold violations.
3. Review tenant audit status and compliance controls in the workspace snapshot.
4. Use workflow execution records and event history for root cause analysis.

## Support Workflow
- When a tenant hits a quota or cost ceiling:
  - Validate the tenant plan and quota configuration.
  - Check whether workflow estimates are higher than expected.
  - Recommend workflow optimization or plan upgrade.
- For invoice questions:
  - Confirm tenant ID and plan from the workspace snapshot.
  - Match invoice line items against workflow execution IDs and agent costs.
- For billing anomalies:
  - Compare runtime `successRate` and `activeRuns` against budget forecasts.
  - Use audit exports to verify tenant-level chargeback.

## Technical References
- Tenant metadata and subscription tiers: `backend/tenant-service/src/index.js`
- Workspace plan snapshot: `backend/workspace-service/src/index.ts`
- Runtime governance and enforcement: `backend/workflow-runtime-engine/src/governance/RuntimeGovernance.ts`
- Memory storage quota enforcement: `backend/ai-memory-knowledge-graph-service/src/memory/MemoryManager.ts`
- Runtime metrics exposure: `backend/workflow-runtime-engine/src/plugins/metrics.ts`
- Billing dashboard signals: `frontend/apps/enterprise-console/app/features/billing/BillingDashboard.tsx`

## Recommendations for Customer Operations
1. Establish a billing escalation protocol for quota exceedance and cost ceiling rejections.
2. Keep tenant metadata and plan information synchronized across tenant and workspace services.
3. Document audit/export schemas for finance and compliance stakeholders.
4. Provide regular operations reports showing tenant spend, quota utilization, and risk findings.
