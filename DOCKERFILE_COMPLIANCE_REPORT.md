# RC-6B Dockerfile Compliance Report

Verification timestamp: 2026-06-09 15:58:00 +05:30

## Verdict

Status: **Pass**

All repository Dockerfiles were standardized to use a numeric non-root user:

```text
USER 1000:1000
```

No Dockerfile now uses a symbolic user such as `node` or `nextjs`.

## Standardization Applied

| Category | Result |
| --- | --- |
| Symbolic users replaced | `USER node` and `USER nextjs` replaced with `USER 1000:1000` |
| Missing users remediated | `USER 1000:1000` inserted before final `CMD` or `ENTRYPOINT` |
| Root users | None found |
| Accepted UID/GID | `1000:1000` |

## Key Files

- `tests/rc6a/Dockerfile`
- `frontend/apps/enterprise-console/Dockerfile`
- `frontend/apps/enterprise-console/Dockerfile.minimal`
- All backend service and agent Dockerfiles under `backend/`

## Verification

The post-remediation scan shows every Dockerfile has `USER 1000:1000`. The RC-6B proof image was rebuilt from the corrected `tests/rc6a/Dockerfile` and tagged for all 22 platform workloads.

Evidence:

- `verification-results/rc6b-image-build.txt`
- `verification-results/rc6b-docker-images.txt`
- `verification-results/rc6b-kind-load.txt`
