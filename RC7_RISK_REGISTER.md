# RC7 Risk Register

## Purpose
Identify commercial launch risks, assess severity, and document mitigations for billing, metering, quotas, and customer operations.

| Risk | Severity | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| Billing metering gaps due to missing tenant labels in metrics | High | Medium | High | Tenant labels are now added to runtime Prometheus metrics; validate invoice exports include tenant IDs. |
| Subscription catalog is not fully formalized | Medium | High | Medium | Subscription catalog metadata has been added to tenant-service and workspace-service. |
| Memory storage quota exceedance handling is not operationalized | Medium | Medium | Medium | Enforce `MEMORY_STORAGE_QUOTA` in AI memory service and document remediation steps for operations. |
| Cost attribution mismatch across agents and invoices | High | Medium | High | Standardize cost export schema and reconcile agent charge rates with workflow event metadata. |
| Quota enforcement false positives or stale state | Medium | Medium | Medium | Ensure `recordStart()`/`recordEnd()` state is resilient and add monitoring for quota hits. |
| Customer operations handoff not documented | Medium | High | Medium | Publish operations runbooks and escalate protocols for cost ceiling and quota incidents. |
| Compliance and audit readiness not fully codified | Medium | Medium | High | Document export schema, retention policy, and tenant audit controls for finance/compliance teams. |

## Notes
- Runtime governance currently enforces quota and cost ceilings, but commercial launch depends on clearly documented tier thresholds.
- The billing platform already surfaces high-level finance signals, reducing risk if export and labeling gaps are addressed.

## Actions
1. Add tenant labels to runtime metrics and billing exports.
2. Formalize subscription and pricing catalog in tenant-service/workspace-service metadata.
3. Document customer operations escalation procedures and audit export requirements.
4. Validate quota enforcement state transitions with automated tests and monitoring.
