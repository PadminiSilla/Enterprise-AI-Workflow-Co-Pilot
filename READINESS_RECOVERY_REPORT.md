# RC-6B Readiness Recovery Report

Verification timestamp: 2026-06-09 15:58:00 +05:30

## Verdict

Status: **Pass**

RC-6B recovered the RC-6A readiness failure.

## Deployment Retest

Executed:

```text
helm --kube-insecure-skip-tls-verify upgrade --install enterprise-copilot infra/helm/enterprise-copilot -f tests/rc6a/values-live-kind.yaml --namespace enterprise-ai --create-namespace --set global.image.tag=rc6b-local --wait --timeout 5m
```

Result:

- Release: `enterprise-copilot`
- Namespace: `enterprise-ai`
- Revision: `7`
- Status: `deployed`

Evidence: `verification-results/rc6b-helm-upgrade.txt`

## Pod Readiness

| Check | Result |
| --- | --- |
| Deployments available | 22/22 |
| Pods Running | 22/22 |
| Pods Ready | 22/22 |
| Restarts | 0 |

Evidence:

- `verification-results/rc6b-cluster-snapshot.txt`
- `verification-results/rc6b-running-pod-count.txt`
- `verification-results/rc6b-helm-status.txt`

## Endpoints

All 22 services have populated legacy Endpoints and EndpointSlices with `ready: true`.

Evidence:

- `verification-results/rc6b-cluster-snapshot.txt`
- `verification-results/rc6b-endpointslices.txt`
- `verification-results/rc6b-endpointslice-readiness.txt`

## Health And Metrics

API gateway service probes returned:

- `/health`: HTTP 200
- `/ready`: HTTP 200
- `/metrics`: HTTP 200

Evidence: `verification-results/rc6b-http-probes.txt`

## Residual Non-Gate Notes

- Kubernetes Metrics API is still unavailable, so HPA resource targets remain `<unknown>`.
- Kind ingress resources exist but do not have an assigned ingress address in this cluster.
