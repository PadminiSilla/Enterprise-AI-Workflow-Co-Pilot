# RC-6A Production Candidate Certification

Verification timestamp: 2026-06-09 15:30:13 +05:30

## Certification Decision

Decision: **No-Go**

RC-6A is not certified as a production candidate. Helm revision 6 is deployed and deployments did recreate pods, but the live workload is not operational.

## Certification Rules

| Rule | Result |
| --- | --- |
| Pods Ready | Fail |
| Endpoints populated with usable Ready backends | Fail |
| Services reachable | Fail |
| Golden Path executes | Fail |

Because the required certification rules are not met, RC-6A cannot receive a 95+ readiness score.

## Primary Blocker

All application pods are blocked by kubelet container config validation:

```text
container has runAsNonRoot and image has non-numeric user (node), cannot verify user is non-root
```

This means the security restriction is still enforced, but the current images do not provide a numeric non-root UID that Kubernetes can verify.

## Secondary Findings

- Standard kubeconfig access fails TLS verification against the kind API server; evidence collection used `--insecure-skip-tls-verify`.
- The Metrics API is unavailable, so HPA targets are `<unknown>` and `kubectl top pods` fails.
- Ingress objects exist but have no assigned address and no Ready service backends.

## Evidence

- `CLUSTER_HEALTH_REPORT.md`
- `POD_READINESS_REPORT.md`
- `SERVICE_ENDPOINT_REPORT.md`
- `LIVE_GOLDEN_PATH_PROOF.md`
- `verification-results/rc6a-cluster-snapshot.txt`
- `verification-results/rc6a-pod-describe.txt`
- `verification-results/rc6a-events.txt`
- `verification-results/rc6a-helm-status.txt`
- `verification-results/rc6a-api-gateway-port-forward.txt`
- `verification-results/rc6a-api-gateway-logs.txt`
- `verification-results/rc6a-pod-metrics.txt`

## Required Remediation

Rebuild or retag the RC-6A images so the container user is a numeric non-root UID, then reload the images into kind and restart the deployments while preserving `runAsNonRoot`.
