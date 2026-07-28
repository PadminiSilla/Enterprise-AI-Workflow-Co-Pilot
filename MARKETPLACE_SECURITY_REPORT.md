# Marketplace Security Report

RC-4 assessment date: 2026-06-08

## Result

Status: Early / not certification ready

Marketplace functionality appears mostly as BFF aggregation and integration/orchestration templates. Security controls for package provenance, dependency validation, ownership, versioning, and publishing governance are not yet complete.

## Validation Matrix

| Area | Finding | Status |
| --- | --- | --- |
| Template imports | JSON workflow templates exist under `orchestration/templates`; no signature, schema attestation, or sandbox import policy was found. | Partial |
| Agent packages | Agent registry validates agent schema and stores tenant-aware agent metadata, but package signature/provenance controls were not found. | Partial |
| Workflow publishing | No complete publish approval flow or immutable version governance found. | Fail |
| Dependency validation | No marketplace dependency allowlist, vulnerability gate, SBOM validation, or package lock verification for imports found. | Fail |
| Package ownership | Agent registry supports tenant IDs and ownership metadata in surrounding services, but marketplace ownership controls are incomplete. | Partial |
| Version controls | Workflow/runtime schemas include versions, but marketplace-specific immutability and rollback rules are missing. | Partial |

## Key Risks

- High: Unsigned workflow templates or agent packages could introduce malicious instructions or unsafe actions.
- High: No dependency validation gate for marketplace imports.
- Medium: Package ownership and maintainer transfer rules are undefined.
- Medium: Marketplace aggregation in BFF relies on caller-supplied tenant context.

## Required Remediation

1. Require signed packages and templates with publisher identity.
2. Add schema validation, SBOM generation, dependency vulnerability checks, and denylisted capability checks.
3. Implement publish approvals and immutable version records.
4. Store package ownership, maintainer list, tenant visibility, and deprecation status.
5. Add marketplace abuse tests for malicious templates, dependency confusion, owner spoofing, and rollback.
