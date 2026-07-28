# Enterprise AI Operating Platform Runbook

## Golden Signals

- Latency: p95 and p99 request latency for BFF, runtime, event bus, memory, and authorization services.
- Traffic: request rate, websocket connections, event throughput, workflow executions.
- Errors: 5xx rate, failed executions, dead-letter events, policy denials, stream failures.
- Saturation: CPU, memory, Redis connections, PostgreSQL connections, Neo4j query latency, queue depth.

## First Response

1. Check Grafana platform dashboard.
2. Check Prometheus alerts.
3. Inspect Loki logs by `tenantId`, `correlationId`, and `service.name`.
4. Open Tempo trace for the failing correlation ID.
5. Verify Redis, PostgreSQL, and Neo4j health.
6. Check HPA and pod restart counts.

## Common Incidents

### BFF Latency Spike

Actions:

```bash
kubectl top pods -n enterprise-ai
kubectl logs -n enterprise-ai deploy/enterprise-copilot-enterprise-copilot-orchestration-bff-service --tail=200
kubectl describe hpa -n enterprise-ai orchestration-bff-hpa
```

Mitigation:

- Scale BFF replicas.
- Check downstream service latency.
- Temporarily increase cache TTL.
- Verify Redis availability.

### Workflow Runtime Failures

Actions:

```bash
kubectl logs -n enterprise-ai deploy/enterprise-copilot-enterprise-copilot-workflow-runtime-engine --tail=300
kubectl get events -n enterprise-ai --sort-by=.lastTimestamp
```

Mitigation:

- Pause high-risk deployments.
- Drain failing queues to DLQ.
- Replay workflow execution from event bus when safe.

### Memory Graph Degradation

Actions:

```bash
kubectl logs -n enterprise-ai statefulset/neo4j --tail=200
kubectl exec -n enterprise-ai statefulset/neo4j -- cypher-shell "RETURN 1"
```

Mitigation:

- Route copilot/context calls to cached memory summaries.
- Disable expensive semantic expansions.
- Restore from latest Neo4j backup if corruption is confirmed.

## Canary Operations

Use Argo Rollouts where installed:

```bash
kubectl argo rollouts get rollout orchestration-bff-service -n enterprise-ai
kubectl argo rollouts promote orchestration-bff-service -n enterprise-ai
kubectl argo rollouts abort orchestration-bff-service -n enterprise-ai
```

## Chaos Testing

Run only in staging unless approved:

```bash
kubectl apply -f infra/k8s/platform/chaos-experiments.yaml
kubectl delete -f infra/k8s/platform/chaos-experiments.yaml
```
