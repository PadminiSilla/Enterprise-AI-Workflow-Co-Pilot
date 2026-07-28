# RC-6A Pod Readiness Report

Verification timestamp: 2026-06-09 15:30:13 +05:30

## Verdict

Status: **Fail**

Pods were recreated after `kubectl delete pod --all -n enterprise-ai`, but none became Ready.

## Readiness Totals

| Resource | Count |
| --- | ---: |
| Deployments | 22 |
| Desired replicas | 22 |
| Recreated pods | 22 |
| Ready pods | 0 |
| Available deployments | 0 |

## Observed Pod State

All recreated pods are `0/1` with `STATUS=CreateContainerConfigError`.

Examples from `verification-results/rc6a-cluster-snapshot.txt`:

```text
pod/enterprise-copilot-enterprise-copilot-api-gateway-5bb57c956wcfx   0/1   CreateContainerConfigError
pod/enterprise-copilot-enterprise-copilot-frontend-7d455947d4-c6d8s   0/1   CreateContainerConfigError
pod/enterprise-copilot-enterprise-copilot-workflow-service-65clt29j   0/1   CreateContainerConfigError
```

## Root Cause Evidence

`verification-results/rc6a-pod-describe.txt` records the repeated kubelet failure for each container:

```text
container has runAsNonRoot and image has non-numeric user (node), cannot verify user is non-root
```

This blocks container creation before health checks, readiness probes, logs, traces, or application metrics can run.

## Readiness Decision

RC-6A fails pod readiness. Under the certification rules, this alone prevents a 95+ readiness score.
