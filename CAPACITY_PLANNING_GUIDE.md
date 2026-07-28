# RC-5 Capacity Planning Guide

RC-5 date: 2026-06-08

## Sizing Principles

- Scale stateless Node services horizontally.
- Isolate Runtime, Event Bus, Memory Graph, BFF, and Collaboration replicas.
- Keep Redis, PostgreSQL, and Neo4j on managed or HA-backed infrastructure for production.
- Size for peak business-hour traffic, not daily averages.
- Keep at least 30% headroom during enterprise steady state.

## Recommended Sizing

| Profile | Service replicas | CPU | Memory | Storage |
| --- | ---: | ---: | ---: | ---: |
| Small Tenant | 1 per service | 8 vCPU total | 16 GB total | 100 GB PostgreSQL, 50 GB Neo4j |
| Medium Tenant | 2 per critical service | 24 vCPU total | 64 GB total | 500 GB PostgreSQL, 250 GB Neo4j |
| Enterprise Tenant | 4 to 8 per critical service | 96 vCPU total | 256 GB total | 2 TB PostgreSQL, 2 TB Neo4j, 500 GB Redis-capable cache tier |

## Enterprise Baseline

| Component | Replicas | CPU/replica | Memory/replica | Notes |
| --- | ---: | ---: | ---: | --- |
| API Gateway | 4 | 1 vCPU | 1 GB | Gateway-only public ingress |
| Orchestration BFF | 4 | 2 vCPU | 2 GB | Dashboard aggregation and websocket ingress |
| Workflow Runtime | 6 | 2 vCPU | 2 GB | Queue consumers and workflow control plane |
| Event Bus | 4 | 2 vCPU | 2 GB | Publish/replay/fanout |
| Memory Graph | 4 | 4 vCPU | 8 GB | Retrieval and context assembly |
| Agent Registry | 3 | 1 vCPU | 1 GB | Routing and health state |
| Collaboration | 4 | 1 vCPU | 2 GB | Websocket sessions |
| Execution agents | 8+ | 2 vCPU | 2 GB | Scale by step throughput |
| PostgreSQL | HA primary/replica | 16 vCPU | 64 GB | Managed preferred |
| Redis | HA cluster/sentinel | 8 vCPU | 32 GB | Queue/cache/pubsub |
| Neo4j | 3-node cluster | 16 vCPU | 64 GB | Pagecache tuned to graph size |

## Storage Planning

| Store | Growth driver | Enterprise recommendation |
| --- | --- | --- |
| PostgreSQL | workflow records, audit, users, auth, integration metadata | Start at 2 TB, monitor 30-day growth, partition high-volume event/audit tables |
| Redis | queues, cache, pub/sub state | 32 GB memory with eviction policy separated between cache and queues |
| Neo4j | memory graph nodes and relationships | Start at 2 TB SSD, tune pagecache, archive stale memory |
| Logs/traces | service telemetry and audit | 30 to 90 day retention depending on compliance tier |

## Autoscaling Signals

- CPU > 65% for 10 minutes.
- P95 latency exceeds SLO for 5 minutes.
- Runtime queue drain estimate > 10 minutes.
- Event Bus publish backlog > 5,000 events.
- Memory Graph cache hit rate < 60% with rising P95.
- Websocket sessions exceed 250 per BFF/collaboration replica.

## Decision

The enterprise tenant profile should run on a minimum 96 vCPU / 256 GB memory application tier plus managed HA data stores. This is sufficient for RC-5 Enterprise Scale Ready with 30% headroom under the modeled 50,000 workflows/day workload.
