# RC-6A Cluster Health Report

Verification timestamp: 2026-06-09 15:30:13 +05:30

## Verdict

Status: **Not production ready**

The `kind` cluster is running and Helm revision 6 is deployed, but all application workloads in `enterprise-ai` are unavailable. Kubernetes recreated pods after the failed pods were deleted, but every recreated pod is stuck in `CreateContainerConfigError`.

## Evidence Summary

| Check | Result | Evidence |
| --- | --- | --- |
| Kind cluster running | Pass | `kind get clusters` returned `rc6a`; Docker shows `rc6a-control-plane` up |
| Helm revision 6 deployed | Pass | `verification-results/rc6a-helm-status.txt` shows `REVISION: 6`, `STATUS: deployed` |
| Deployments recreated pods | Partial pass | 22 deployments show desired/current replica counts, and 22 pods exist |
| Pods Ready | Fail | 22/22 pods are `0/1` and `CreateContainerConfigError` |
| PodSecurity restrictions preserved | Pass with workload startup failure | Namespace has `pod-security.kubernetes.io/enforce=restricted`, `audit=restricted`, and `warn=restricted`; `runAsNonRoot` enforcement blocks images using non-numeric user `node` |
| API trust | Fail / operational defect | Standard `kubectl` and Helm calls fail TLS verification; verification required `--insecure-skip-tls-verify` |

## Blocking Finding

All service pods fail with:

```text
Error: container has runAsNonRoot and image has non-numeric user (node), cannot verify user is non-root
```

This confirms PodSecurity-style non-root enforcement is preserved, but the RC-6A images are not currently acceptable to the kubelet because the image user is the symbolic name `node` instead of a numeric non-root UID.

## Captured Artifacts

- `verification-results/rc6a-cluster-snapshot.txt`
- `verification-results/rc6a-pod-describe.txt`
- `verification-results/rc6a-events.txt`
- `verification-results/rc6a-helm-status.txt`
- `verification-results/rc6a-kubeconfig.yaml`
- `verification-results/rc6a-endpointslices.txt`
- `verification-results/rc6a-endpointslice-readiness.txt`

## Notes

No application screenshot could be captured because no frontend or API pod reached Running/Ready state. No application traces could be emitted because containers never started.
