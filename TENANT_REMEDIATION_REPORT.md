# Tenant Remediation Report

RC-4A remediation date: 2026-06-08

## Result

Status: Remediated for Enterprise Pilot

## Implemented Controls

- BFF tenant resolver now rejects missing `x-tenant-id` and `x-user-id`; removed `tenant-acme` and `anonymous` defaults.
- Event Bus publish, subscribe, search, get-by-id, and replay schemas now require tenant context.
- Event Bus persistence now enforces `id + tenant_id` and `correlation_id + tenant_id` lookups.
- Memory Graph `GET /memory/:id` now uses header tenant only and rejects mismatched query tenant.
- Agent Registry register, heartbeat, resolve, list, capabilities, and deregister schemas now require tenantId.
- Workflow Runtime request schema now requires tenantId.
- Workflow Runtime execution read, event read, resume, and cancel now check request tenant against persisted execution tenant.
- Workflow Runtime execution and event tables now include `tenant_id` columns and tenant indexes.
- Workflow Compiler compile requests now require body tenantId and matching `x-tenant-id`.
- Authorization list endpoints now require tenantId query scope.

## Services Covered

| Service | Remediation |
| --- | --- |
| auth-service | Existing JWT validation retained; no Critical/High RC-4A code finding required source change. |
| authorization-service | Tenant-required list endpoints and canonical role seed added. |
| workflow-runtime-engine | Mandatory tenantId, tenant-scoped event/execution persistence, runtime tenant checks. |
| workflow-compiler-service | Mandatory tenantId and header/body tenant match. |
| agent-registry-service | Tenant-required schemas and tenant-scoped capability/list queries. |
| universal-event-bus-service | Tenant-required publish/subscribe/query/replay/get. |
| ai-memory-knowledge-graph-service | Header-only tenant source and cross-tenant query rejection. |
| marketplace/BFF | Tenant-aware marketplace trust filtering. |
| orchestration-bff-service | Fail-closed tenant/user context resolver. |

## Residual Work

Network-policy proof and service-mesh identity enforcement remain recommended before production-candidate status.
