# Runtime Governance Report

RC-4 assessment date: 2026-06-08

## Result

Status: Partially ready

Runtime schemas support governance concepts, but enforcement is incomplete for enterprise certification.

## Validation Matrix

| Area | Finding | Status |
| --- | --- | --- |
| Human approvals | Workflow step schema includes `human-review` and `approval`; resume supports `approved` and `rejected`. | Partial |
| Audit logs | Runtime stores execution events; Authorization and Memory services have audit tables/logs. | Partial |
| Workflow replay | Event Bus replay exists by correlation ID; runtime event history exists by execution ID. | Partial |
| Rollback controls | Step schema includes rollback strategy and compensation metadata. Enforcement evidence is incomplete. | Partial |
| Agent permissions | Agent registry validates registration/heartbeat/resolve schemas; runtime invokes agents, but no per-agent permission enforcement was found in runtime routes. | Partial |
| Cost controls | No hard budget, token, spend, or cost-limit enforcement found. | Fail |
| Execution limits | Step timeout and retry limits are schema-bounded. Global execution concurrency and tenant quotas are not proven. | Partial |

## Key Risks

- High: Runtime execute/resume/cancel routes do not enforce tenant authorization directly.
- High: Runtime DB schema lacks tenant_id columns for efficient isolation and audit.
- Medium: Approval and rollback controls exist in schemas but need enforcement tests.
- Medium: No tenant cost budgets or execution quotas were found.

## Required Remediation

1. Add tenant_id, owner_id, and correlation_id columns to runtime execution/event tables.
2. Require Authorization Service checks for execute, resume, cancel, replay, and rollback.
3. Add approval policy enforcement with approver role validation.
4. Add tenant execution quotas, timeout ceilings, concurrency limits, and cost budgets.
5. Add replay/rollback abuse tests.
