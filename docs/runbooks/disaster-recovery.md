# Disaster Recovery

## Recovery Objectives

- RTO: 60 minutes for core workflow execution and BFF APIs.
- RPO: 15 minutes for PostgreSQL and Redis-backed operational state.
- RPO: 60 minutes for Neo4j memory graph snapshots unless managed backups provide better guarantees.

## Backup Scope

- PostgreSQL: workflow metadata, users, tenants, approvals, collaboration metadata.
- Redis: queues, cache, event-stream transient state where configured.
- Neo4j: knowledge graph, memory entities, semantic links.
- Object storage: workflow artifacts, exports, evidence packets.
- Kubernetes: Helm release history, values files, sealed/external secret references.

## Scheduled Backups

The Helm chart includes backup CronJobs for PostgreSQL and Neo4j. In production, write outputs to immutable object storage with lifecycle retention.

```bash
kubectl get cronjobs -n enterprise-ai
kubectl create job -n enterprise-ai --from=cronjob/enterprise-copilot-enterprise-copilot-postgres-backup manual-postgres-backup
```

## Restore PostgreSQL

1. Scale dependent services to zero.
2. Restore managed database snapshot or run `psql` against the selected dump.
3. Run migrations.
4. Restart services and verify `/ready`.

```bash
kubectl scale deploy -n enterprise-ai --all --replicas=0
psql "$DATABASE_URL" < restored.sql
kubectl scale deploy -n enterprise-ai --all --replicas=2
```

## Restore Neo4j

1. Stop memory graph service.
2. Restore Neo4j dump or managed snapshot.
3. Run graph schema migrations.
4. Re-enable memory graph service.

## Regional Failover

1. Promote standby database replicas.
2. Update DNS and ingress targets.
3. Deploy Helm release with production values in failover cluster.
4. Rehydrate Redis queues from durable event bus if required.
5. Validate workflow execution, copilot context, marketplace, and collaboration flows.

## Validation Checklist

- `/health` and `/ready` pass for all services.
- BFF `/workspace/overview` returns tenant context.
- Workflow runtime can execute a smoke workflow.
- Event bus emits and replays events.
- Copilot context includes memory and planning recommendations.
- Grafana, Prometheus, Loki, and Tempo are receiving data.
