# RC-7A Risk Register

## Purpose
Track risks specific to revenue protection, billing validation, and SaaS readiness for RC-7A.

## Risks
1. Metric collision and registry reuse
   - Impact: test instability, incorrect billing attribution.
   - Status: mitigated by clearing `prom-client` registries in tests.
   - Owner: engineering team.

2. Incomplete billing export schema
   - Impact: errors in downstream billing systems and audit failures.
   - Status: open.
   - Mitigation: define and validate a production-grade export payload.

3. Quota enforcement alerting gaps
   - Impact: quota violations may be missed until customer impact occurs.
   - Status: open.
   - Mitigation: add monitoring/alerting for `429` and quota-exceeded events.

4. Cost attribution inconsistency across services
   - Impact: billing disputes and inaccurate SaaS usage reports.
   - Status: partially mitigated.
   - Mitigation: unify label naming and metric schemas across runtime, memory, and event bus services.

5. Subscription lifecycle drift
   - Impact: tenant may consume resources beyond plan due to stale metadata.
   - Status: open.
   - Mitigation: add periodic reconciliation and subscription snapshot validation.

## Action Items
- [x] Fix Prometheus registry collision in event bus tests
- [ ] Document billing export schema and line-item mapping
- [ ] Add alerting for runtime and memory quota violations
- [ ] Validate subscription state refresh in live tenant scenarios
- [ ] Add end-to-end billing reconciliation tests
