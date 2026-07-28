# Cost Attribution Report

## Summary
Fixed tenant identifiers and runtime event metadata enable accurate cost attribution for workflows, agents, and invoices.

## Attribution Sources
- `frontend/apps/enterprise-console/app/features/billing/BillingDashboard.tsx` shows:
  - agent-level cost details (`agent.costPerRun`)
  - workflow spend today and projected monthly cost
  - tenant invoice attribution via `platform.tenant.id`
- `backend/workflow-runtime-engine/src/repositories/ExecutionRepository.ts` persists execution records with `tenant_id` and related workflow metadata.
- Event stores capture tenant-aware workflow events across lifecycle transitions.

## Tenant Attribution
- Runtime controller enforces `x-tenant-id` on workflow requests and validates that the body tenant matches request body tenant.
- Every workflow execution and runtime event now includes a tenant context, and Prometheus metrics are labeled with `tenantId` for tenant-specific billing analysis.
- Invoice readiness is supported by including tenant ID, workflow ID, and execution state in exports.

## Agent Cost Allocation
- The billing UI includes per-agent billing signals with:
  - agent name
  - agent type
  - cost per run
  - queue depth
- This provides a foundation for chargeback and optimization by agent capability.

## Invoice and Audit Readiness
- `BillingDashboard` intentionally surfaces:
  - `Tenant plan`
  - `Invoice attribution`
  - `Governance status`
- Audit-ready export design should attach tenant IDs, execution IDs, and policy findings to billing records.

## Recommendations
1. Standardize an export schema with tenant, workflow, agent, cost, status, and governance fields.
2. Align cost attribution with tenant plan and subscription tier metadata from tenant and workspace services.
3. Add cost attribution labels to internal metrics for tenant-level reporting.
