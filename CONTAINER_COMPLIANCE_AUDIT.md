# RC-6B Container Compliance Audit

Verification timestamp: 2026-06-09 15:58:00 +05:30

## Audit Verdict

Status: **Remediated**

The RC-6A failure was caused by Kubernetes `runAsNonRoot` validation rejecting images that used the symbolic user `node`. RC-6B audited every Dockerfile in the repository and normalized image user declarations to numeric UID/GID.

## Initial Findings

| Finding | Count | Files |
| --- | ---: | --- |
| `USER node` | 1 | `tests/rc6a/Dockerfile` |
| `USER nextjs` | 1 | `frontend/apps/enterprise-console/Dockerfile` |
| `USER root` | 0 | None |
| Missing `USER` | 33 | All remaining Dockerfiles |
| Missing Dockerfile-level `runAsUser` | 35 | Dockerfiles do not define Kubernetes pod fields; chart hardening supplies runtime `runAsUser` |

## Dockerfiles Audited

Total Dockerfiles audited: **35**

All audited Dockerfiles now contain:

```text
USER 1000:1000
```

Evidence:

- Static scan: `rg -n "^\s*USER\b" ...`
- Rebuild input: `tests/rc6a/Dockerfile`
- Rebuilt image list: `verification-results/rc6b-docker-images.txt`

## Decision

The symbolic-user RC-6A blocker has been removed from the image build surface.
