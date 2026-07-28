# RBAC Remediation Report

RC-4A remediation date: 2026-06-08

## Result

Status: Remediated for Enterprise Pilot

## Implemented Controls

- Added canonical platform roles: Owner, Admin, Manager, Developer, Operator, Viewer.
- Added legacy alias normalization for existing role strings such as `platform-admin`, `workflow-owner`, `sre`, `auditor`, `service`, and `user`.
- Added hierarchy-aware role checks and permission checks.
- Added canonical Authorization Service role seed helper.
- Runtime governance now enforces approval-role requirements for approval/human-review resumes.
- RC-4A retest validates role canonicalization, hierarchy, and permission outcomes.

## Permission Coverage

| Area | Status |
| --- | --- |
| UI permissions | Canonical role model available for frontend adoption; full UI gate migration remains follow-up. |
| API permissions | Gateway/authorization roles now have canonical mapping support. |
| Runtime permissions | Approval and operational runtime actions now have guardrails. |
| Marketplace permissions | Marketplace policy enforces trusted tenant-owned assets; import/publish should use Manager/Admin/Owner. |

## Residual Work

Replace all hard-coded role strings across UI copy and route guards with the shared canonical constants.
