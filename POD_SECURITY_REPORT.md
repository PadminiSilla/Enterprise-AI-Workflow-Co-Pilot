# RC-6B Pod Security Report

Verification timestamp: 2026-06-09 15:58:00 +05:30

## Verdict

Status: **Pass**

The Helm deployment template now renders Restricted-compatible pod and container security contexts.

## Chart Hardening

Updated `infra/helm/enterprise-copilot/templates/deployment.yaml` to render:

```yaml
securityContext:
  runAsUser: 1000
  runAsGroup: 1000
  runAsNonRoot: true
```

and per container:

```yaml
securityContext:
  runAsUser: 1000
  runAsGroup: 1000
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  capabilities:
    drop:
      - ALL
  readOnlyRootFilesystem: true
```

## Runtime Verification

All 22 pods report:

- `RUN_AS_USER=1000`
- `RUN_AS_GROUP=1000`
- `NON_ROOT=true`
- `RO_ROOTFS=true`
- `ALLOW_PRIV_ESC=false`

Evidence: `verification-results/rc6b-pod-security-runtime.txt`

## Namespace Policy

The namespace remains under Restricted Pod Security enforcement:

```text
pod-security.kubernetes.io/enforce=restricted
pod-security.kubernetes.io/audit=restricted
pod-security.kubernetes.io/warn=restricted
```

Evidence: `verification-results/rc6b-namespace-security.txt`
