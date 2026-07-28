# RC-6A Service Endpoint Report

Verification timestamp: 2026-06-09 15:30:13 +05:30

## Verdict

Status: **Fail**

Services exist, but usable service backends are not available because the pods are Pending and not Ready.

## Services

The namespace contains 22 ClusterIP services, including:

- `enterprise-copilot-enterprise-copilot-api-gateway` on port `8080`
- `enterprise-copilot-enterprise-copilot-frontend` on port `3000`
- `enterprise-copilot-enterprise-copilot-orchestration-bff-service` on port `8098`

Full service output: `verification-results/rc6a-cluster-snapshot.txt`.

## Endpoints

Legacy Endpoints objects are present but empty in `verification-results/rc6a-cluster-snapshot.txt`.

EndpointSlice objects contain pod IP records in `verification-results/rc6a-endpointslices.txt`, but the backing pods are not Running/Ready. A direct port-forward reachability probe failed:

```text
error: unable to forward port because pod is not running. Current status=Pending
```

Captured in `verification-results/rc6a-api-gateway-port-forward.txt`.

## Health, Ready, Metrics

| Probe | Result | Reason |
| --- | --- | --- |
| `/health` | Fail | API gateway service cannot be port-forwarded to a running pod |
| `/ready` | Fail | No Ready backend exists |
| `/metrics` | Fail | No running application container; Kubernetes Metrics API also unavailable |

Kubernetes metrics capture attempt:

```text
error: Metrics API not available
```

Captured in `verification-results/rc6a-pod-metrics.txt`.

## Ingress And Networking

Ingress resources exist for:

- `api.enterprise-copilot.example.com`
- `enterprise-copilot.example.com`
- `bff.enterprise-copilot.example.com`

They have no address assigned in the captured output, and they cannot route live application traffic without Ready service backends.

## Decision

RC-6A fails service endpoint readiness and service reachability. Under the certification rules, this prevents a 95+ readiness score.
