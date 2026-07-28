# Usage Metering Report

## Summary
The platform captures usage signals across workflow execution, step lifecycle events, tenant metadata, HTTP request latency, and memory storage usage. These signals are ready for commercial metering and audit export because tenant attribution is enforced throughout the runtime path and explicit tenant labels have been added to Prometheus metrics.

## Key Metering Signals
- Workflow executions: tracked as total workflow execution events in `backend/workflow-runtime-engine/src/plugins/metrics.ts`.
- Step lifecycle events: counted by type and tenant for fine-grained operational usage.
- Request latency and service health: exposed through Prometheus-compatible `/metrics` instrumentation with tenant labels.
- Memory storage usage: tenant storage counts are now enforced and reported by the memory service to support quota-based metering.
- Tenant attribution: every runtime event includes `tenantId` and execution identifiers, enabling tenant-level chargeback.

## Evidence from Platform
- `frontend/apps/enterprise-console/app/features/billing/BillingDashboard.tsx` surfaces `platform.workflows.costToday`, `activeRuns`, and `successRate` for operational billing visibility.
- `backend/workflow-runtime-engine/src/repositories/ExecutionRepository.ts` persists `tenant_id` and indexes by tenant for high-confidence invoice allocation.
- `backend/workflow-runtime-engine/src/controllers/WorkflowRuntimeController.ts` requires `x-tenant-id` and validates tenant consistency for runtime operations.
- `backend/workflow-runtime-engine/src/plugins/metrics.ts` registers Prometheus metrics and exposes them on `/metrics`.

## Metering Architecture
- Tenant-level metadata is provided by `backend/tenant-service` and `backend/workspace-service`.
- Workflow runtime enforces tenants on every start/resume/cancel/read operation.
- Execution and event stores are indexed by `tenant_id`, enabling per-tenant usage aggregation.

## Recommendations
1. Use runtime metrics and event stores together to build daily and monthly tenant usage reports.
2. Ensure audit-ready export formats include workflow IDs, tenant IDs, execution IDs, and cost estimates.
3. Extend current metrics with explicit `tenant_id` labels when exporting Prometheus data for tenant-level billing dashboards.
