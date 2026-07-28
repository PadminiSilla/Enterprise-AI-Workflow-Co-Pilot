# RC4A Risk Register

RC-4A date: 2026-06-08

| ID | Risk | Rating | Status | Mitigation |
| --- | --- | --- | --- | --- |
| RC4A-001 | Service mesh/network policy proof is incomplete. | Medium | Open | Add Kubernetes NetworkPolicy/service identity verification evidence. |
| RC4A-002 | Marketplace signing is policy-level, not full cryptographic PKI. | Medium | Open | Add publisher keys, signatures, SBOM, and immutable package releases. |
| RC4A-003 | Runtime quota tracking is process-local. | Medium | Open | Move quota counters to Redis/Postgres for horizontally scaled runtime. |
| RC4A-004 | Explicit JWT tamper fuzzing is not yet implemented. | Medium | Open | Add forged alg, expired token, wrong audience, and signature mutation tests. |
| RC4A-005 | UI role gating still needs full migration to canonical constants. | Low | Open | Replace remaining UI role strings with shared role map. |
| RC4A-006 | Node runtime used for tests is outside repo engine range. | Low | Open | Run final CI on Node 22 or another supported version. |

No Critical or High RC-4 risks remain open after this sprint.
