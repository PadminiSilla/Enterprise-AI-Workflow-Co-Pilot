# RC6 Go/No-Go Decision

RC-6 date: 2026-06-08

## Decision

No-Go for Production Launch Candidate.

## Reason

The platform has strong static production readiness, clean Helm lint, rendered production manifests, probes, autoscaling definitions, ingress, observability, PDBs, security contexts, and prior RC-5 scale readiness.

However, RC-6 explicitly requires live production deployment, service mesh validation, disaster recovery drills, deployment promotion validation, observability evidence, and a production golden path capture. Those cannot be certified because `kubectl config current-context` returns `current-context is not set`.

## Current Score

94/100

Thresholds:

- `>=95`: Production Launch Candidate
- `>=98`: Production Launch Ready

## Go Criteria

Move to Go only after:

- Production cluster context is configured.
- Helm install succeeds in the production namespace.
- All critical services are ready and reachable.
- Mesh mTLS and traffic policies are validated.
- DR drills are completed with measured recovery times.
- Dev to staging to production promotion is executed with rollback evidence.
- Golden path traces, screenshots, metrics, and logs are captured.

## Final Call

No-Go. The platform is close, but production launch candidate status needs live evidence, not just rendered manifests.
