# RC4 Risk Register

RC-4 assessment date: 2026-06-08

| ID | Risk | Rating | Owner | Mitigation |
| --- | --- | --- | --- | --- |
| RC4-001 | BFF defaults missing tenant to `tenant-acme`. | High | Platform Security | Reject missing tenant/user headers; add negative tests. |
| RC4-002 | Runtime tables and routes lack first-class tenant enforcement. | High | Runtime Engineering | Add tenant columns, authz checks, and isolation tests. |
| RC4-003 | Event Bus read/replay tenant filter is optional. | High | Platform Events | Require tenant context for every read/replay path. |
| RC4-004 | Production Helm contains local internal secret fallback. | Critical | Cloud Security | Remove static secret values and require Key Vault/ExternalSecret injection. |
| RC4-005 | Requested RBAC roles are not canonicalized. | High | Governance | Implement Owner/Admin/Manager/Developer/Operator/Viewer in shared policy seed. |
| RC4-006 | Marketplace package provenance controls are missing. | High | Marketplace | Require signatures, ownership, dependency validation, and publish approvals. |
| RC4-007 | Internal services exposed in Compose. | Medium | DevOps | Bind internal ports only for local profiles or document non-production use. |
| RC4-008 | Cost controls and tenant quotas are missing. | Medium | Runtime/FinOps | Add budget, concurrency, token, and execution caps. |
| RC4-009 | GDPR evidence is incomplete. | Medium | Compliance | Add data inventory, retention, deletion, and DSR workflows. |
