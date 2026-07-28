# RC-6B Production Certification

Verification timestamp: 2026-06-09 15:58:00 +05:30

## Certification Decision

Decision: **Go**

RC-6B is certified as a recovered production candidate for the live kind validation scope.

## Certification Gates

| Gate | Result |
| --- | --- |
| Pods Ready | Pass: 22/22 Ready |
| Endpoints Ready | Pass: all 22 services populated; EndpointSlices report `ready: true` |
| Services Reachable | Pass: `/health`, `/ready`, and `/metrics` returned HTTP 200 |
| Golden Path Executes | Pass: Workflow -> Runtime -> Event Bus -> Memory -> Observability returned HTTP 200 at every hop |

## Recovery Summary

RC-6A failed because Kubernetes could not verify symbolic image user `node` under `runAsNonRoot`. RC-6B corrected the image and chart compliance surface:

- All Dockerfiles now use `USER 1000:1000`.
- Helm deployments render numeric `runAsUser` and `runAsGroup`.
- Containers run with `runAsNonRoot: true`.
- Privilege escalation is disabled.
- Root filesystems are read-only.
- Restricted namespace labels remain enforced.

## Evidence Package

- `CONTAINER_COMPLIANCE_AUDIT.md`
- `DOCKERFILE_COMPLIANCE_REPORT.md`
- `POD_SECURITY_REPORT.md`
- `IMAGE_REBUILD_REPORT.md`
- `READINESS_RECOVERY_REPORT.md`
- `LIVE_PLATFORM_PROOF.md`
- `verification-results/rc6b-cluster-snapshot.txt`
- `verification-results/rc6b-pod-security-runtime.txt`
- `verification-results/rc6b-http-probes.txt`
- `verification-results/rc6b-golden-path.txt`

## Residual Notes

The Kubernetes Metrics API remains unavailable in this kind cluster, and ingress resources do not have assigned addresses. These did not block the stated RC-6B certification gates because service reachability and application metrics were verified directly.
