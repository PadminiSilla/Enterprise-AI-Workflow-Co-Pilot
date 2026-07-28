# RBAC Validation Report

RC-4 assessment date: 2026-06-08

## Result

Status: Partially ready

The requested enterprise role taxonomy is not implemented as specified. The repo currently uses multiple overlapping role vocabularies:

- Requested: Owner, Admin, Manager, Developer, Operator, Viewer
- Workspace service/frontend: Owner, Admin, Developer, SRE, Viewer, Auditor
- Docs/gateway: admin, manager, user, service, platform-admin, workflow-owner, integration
- Authorization service: dynamic role records and permissions, not a fixed named role set

## Validation Matrix

| Control | Finding | Status |
| --- | --- | --- |
| Owner | Present in workspace demo state only; not mapped to authorization permissions. | Partial |
| Admin | Present in several forms, but casing and semantics differ. | Partial |
| Manager | Present in docs/gateway role checks, absent from workspace role enum. | Partial |
| Developer | Present in workspace role enum, not mapped in authorization defaults. | Partial |
| Operator | Not found as a first-class role. | Fail |
| Viewer | Present in workspace and some route checks. | Partial |
| Route access | Gateway has route role checks for users, integrations, projects, diagrams. No complete role-route matrix. | Partial |
| API access | Authorization Service supports resource/action decisions and tenant boundary guard. | Partial |
| UI visibility | Frontend sends role headers/fallbacks, but evidence of role-gated UI visibility is incomplete. | Partial |
| Runtime actions | Runtime execute/resume/cancel endpoints do not call Authorization Service directly. | Fail |
| Workflow actions | Authorization test covers workflow execute allowed/denied behavior in the mock harness. | Partial |

## Test Evidence

- `security-tenancy.e2e.test.ts`: passed 1/1.
- Test validates privileged workflow execution and viewer mutation rejection.
- `auth-middleware.test.ts`: passed 1/1 for internal request signature verification.

## Required Remediation

1. Define a single canonical role model: Owner, Admin, Manager, Developer, Operator, Viewer.
2. Seed Authorization Service with canonical roles, inheritance, and permissions.
3. Add a route/API/UI/runtime/workflow access matrix as executable tests.
4. Enforce Authorization Service decisions in runtime execute, resume, cancel, replay, and rollback actions.
5. Remove ad hoc role strings from gateway/frontend in favor of shared constants.
