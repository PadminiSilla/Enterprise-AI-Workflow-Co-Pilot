# Quota Enforcement Report

## Summary
Runtime governance enforces tenant quotas and cost ceilings for workflow execution. The platform blocks unauthorized workflow starts when tenants exceed configured consumption limits, and tenant storage quotas are now enforced for AI memory storage as an additional commercial usage control.

## Enforcement Mechanisms
- `backend/workflow-runtime-engine/src/governance/RuntimeGovernance.ts` implements quota and cost enforcement.
- `authorizeStart()` validates:
  - `tenantId` presence
  - workflow estimated cost against a tenant cost ceiling
  - current tenant execution count against execution quota
  - requested agent capabilities against allowed capability lists
- `backend/ai-memory-knowledge-graph-service/src/memory/MemoryManager.ts` enforces per-tenant memory storage quotas using `MEMORY_STORAGE_QUOTA`.
- Default controls:
  - `DEFAULT_TENANT_EXECUTION_QUOTA = 100`
  - `DEFAULT_COST_CEILING = 100`

## Cost Ceiling Logic
- `enforceCostCeiling()` derives estimated cost from:
  - `workflow.metadata.estimatedCost`
  - or `request.input.estimatedCost`
- If estimated cost exceeds the configured ceiling, the request is rejected with `COST_CEILING_EXCEEDED`.

## Execution Quota Logic
- `recordStart()` increments active tenant execution counts.
- `recordEnd()` decrements the count.
- `enforceExecutionQuota()` rejects additional starts once the current active execution count reaches the quota.
- Rejections return `EXECUTION_QUOTA_EXCEEDED`.

## Tenant Consistency and Guardrails
- `authorizeResume()`, `authorizeRead()`, and `authorizeCancel()` all enforce tenant ownership of execution state.
- Approval workflows require Owner/Admin/Manager roles for approval signals on human-review steps.
- Dangerous agent capabilities such as `secrets:read`, `tenant:administer`, and `rbac:manage` are blocked unless explicitly allowed.

## Operational Readiness
- The billing dashboard includes governance guardrail descriptions and plan readiness indicators.
- Error handling flows should surface `COST_CEILING_EXCEEDED` and `EXECUTION_QUOTA_EXCEEDED` clearly to tenant operations.

## Recommendations
1. Extend quota metadata into tenant plans and make it visible in tenant-management views.
2. Add alerting for quota exhaustion events and sudden cost-ceiling hits.
3. Persist quota and ceiling overrides in tenant configuration to support commercial tiering.
