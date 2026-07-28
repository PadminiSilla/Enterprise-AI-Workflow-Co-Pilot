# RC-6B Image Rebuild Report

Verification timestamp: 2026-06-09 15:58:00 +05:30

## Verdict

Status: **Pass**

The RC-6B proof image was rebuilt from the corrected numeric-user Dockerfile and tagged for all 22 platform workloads.

## Image Tag

Tag used for deployment:

```text
rc6b-local
```

## Rebuilt Workload Images

All 22 workload tags were created with image ID prefix `438294c90e15`, including:

- `enterprise-copilot/frontend:rc6b-local`
- `enterprise-copilot/api-gateway:rc6b-local`
- `enterprise-copilot/workflow-runtime-engine:rc6b-local`
- `enterprise-copilot/universal-event-bus-service:rc6b-local`
- `enterprise-copilot/ai-memory-knowledge-graph-service:rc6b-local`
- `enterprise-copilot/orchestration-bff-service:rc6b-local`

Full list: `verification-results/rc6b-docker-images.txt`

## Kind Load

All rebuilt tags were loaded into the `rc6a` kind cluster.

Evidence:

- `verification-results/rc6b-image-build.txt`
- `verification-results/rc6b-kind-load.txt`
