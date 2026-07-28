# Security Retest Report

RC-4A retest date: 2026-06-08

## Executed Tests

Command:

`corepack pnpm exec vitest run tests/security/rc4a-remediation.test.ts tests/e2e-platform/suites/security-tenancy.e2e.test.ts tests/unit/auth-middleware.test.ts --reporter=verbose`

Result:

- Test files: 3 passed
- Tests: 7 passed

## Coverage

| Category | Result |
| --- | --- |
| Tenant isolation tests | Passed: BFF missing tenant/user rejection, Event Bus tenant-required schemas, prior e2e tenant/RBAC test. |
| Privilege escalation tests | Passed: canonical RBAC hierarchy and permission denial for Viewer execute. |
| API abuse tests | Passed at control level: runtime quota rejection. Live rate-limit abuse test remains production-candidate work. |
| JWT tampering tests | Passed existing internal auth signature test; explicit JWT tamper fuzzing remains production-candidate work. |
| Marketplace security tests | Passed: owner mismatch, invalid signature, untrusted version, denied dependency. |

## Type Check / Build Evidence

Passed:

- `workflow-runtime-engine run type-check`
- `orchestration-bff-service run type-check`
- `universal-event-bus-service run type-check`
- `agent-registry-service run type-check`
- `ai-memory-knowledge-graph-service run type-check`
- `integration-service run build`
- `@eaiwc/api-gateway run type-check`
- `workflow-compiler-service run type-check`
- `authorization-service run type-check`
- `autonomous-planning-optimization-engine run type-check`
- `@enterprise-copilot/shared run build`

Note: commands emitted the existing Node v24 engine warning because the repo expects Node >=20.12.0 <23.
