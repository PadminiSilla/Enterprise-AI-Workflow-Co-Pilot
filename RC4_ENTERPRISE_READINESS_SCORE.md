# RC4 Enterprise Readiness Score

RC-4 assessment date: 2026-06-08

## Score

Overall: 82/100

Thresholds:

- `>=90`: Enterprise Pilot Ready
- `>=95`: Enterprise Production Ready

Result: Below automatic pilot threshold, but conditionally pilotable with restrictions because foundational controls exist and targeted security tests passed.

## Breakdown

| Domain | Score |
| --- | ---: |
| Tenant isolation | 78 |
| RBAC | 72 |
| Secrets and credentials | 68 |
| Marketplace security | 58 |
| Runtime governance | 74 |
| Compliance readiness | 70 |
| Security testing | 66 |
| Observability/audit support | 82 |
| Deployment/network posture | 76 |

## Certification Interpretation

The platform is not yet at the requested `>=90` Enterprise Pilot Ready threshold. A restricted pilot is reasonable only if the high-risk controls in the risk register are accepted and tracked. Production readiness requires closing all Critical and High RC-4 risks and re-running the security test suite.
