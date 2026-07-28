# Compliance Readiness Report

RC-4 assessment date: 2026-06-08

## Result

Status: Enterprise pilot with restrictions only

## Framework Assessment

| Framework | Readiness | Notes |
| --- | --- | --- |
| SOC2 | 72/100 | Good direction on auth, audit, observability, incident docs, and deployment hardening. Needs consistent access control, evidence retention, change management, secret scanning, vendor/security review, and runtime governance. |
| ISO27001 | 70/100 | Security architecture and runbooks exist. Needs formal risk treatment, asset inventory, access review workflow, supplier controls, and complete production secret management. |
| GDPR | 63/100 | Tenant isolation and audit foundations exist. Needs data inventory, lawful basis records, DSR workflows, retention/deletion controls, subprocessor records, and cross-border transfer documentation. |
| Enterprise Procurement | 74/100 | Strong platform narrative and deployment docs. Needs security questionnaire evidence, SSO/SCIM production proof, pen test evidence, DPAs, SOC2 plan, and vulnerability management process. |

## Required Evidence Before Production

1. Full role and tenant isolation test suite with negative cases.
2. Secret scanning and dependency vulnerability reports.
3. Data classification and retention policy.
4. Incident response tabletop record.
5. Vendor/subprocessor list and DPA package.
6. Access review and audit evidence export.
7. Production network isolation proof.
