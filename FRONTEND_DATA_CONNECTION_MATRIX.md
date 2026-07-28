# RC-3 Frontend Data Connection Matrix

Generated: 2026-06-08

Primary target service: `orchestration-bff-service`

Primary frontend integration files:
- `frontend/apps/enterprise-console/app/services/bff-api.ts`
- `frontend/apps/enterprise-console/app/services/platform-api.ts`
- `frontend/apps/enterprise-console/app/features/marketplace/services/marketplace-service.ts`
- `frontend/apps/enterprise-console/app/lib/realtime.ts`

| Route | Current Data Source | Target Service | API Endpoint | Connection Status | Priority |
|---|---|---|---|---|---|
| `/` | Mission Control redirect/root page | Enterprise console shell | N/A | Static route | P2 |
| `/dashboard` | `usePlatformSnapshot`, `useRuntimeSnapshot` | `orchestration-bff-service` | `GET /workspace/overview`, runtime gateway fallback | BFF connected for workspace overview | P0 |
| `/runtime` | `UnifiedPlatformView`, runtime snapshot | `orchestration-bff-service`, runtime gateway | `GET /workspace/overview`, `GET /api/v1/platform/runtime` | BFF connected for platform context; runtime API fallback retained | P0 |
| `/observability` | `UnifiedPlatformView`, runtime metrics | `orchestration-bff-service`, observability service | `GET /workspace/overview`, `GET /api/v1/observability/snapshot` | BFF connected for shell metrics; observability fallback retained | P0 |
| `/copilot` | Copilot workspace services and websocket | `orchestration-bff-service` | `GET /copilot/context`, `POST /stream/copilot` | Service path exists; critical context endpoint identified | P0 |
| `/copilot/workflows` | Copilot workspace module | `orchestration-bff-service` | `GET /copilot/context?workflowId=...` | Target endpoint identified | P1 |
| `/copilot/debug` | Copilot workspace module | `orchestration-bff-service` | `GET /copilot/context?executionId=...` | Target endpoint identified | P1 |
| `/copilot/memory` | Copilot workspace module | `orchestration-bff-service` | `GET /copilot/context` | Target endpoint identified | P1 |
| `/copilot/agents` | Copilot workspace module | `orchestration-bff-service` | `GET /copilot/context` | Target endpoint identified | P1 |
| `/copilot/recommendations` | Copilot workspace module | `orchestration-bff-service` | `GET /copilot/context` | Target endpoint identified | P1 |
| `/marketplace` | Marketplace feature service | `orchestration-bff-service` | `GET /marketplace/featured` | BFF connected | P0 |
| `/marketplace/workflows` | Marketplace feature service | `orchestration-bff-service` | `GET /marketplace/featured` | BFF connected | P1 |
| `/marketplace/agents` | Marketplace feature service | `orchestration-bff-service` | `GET /marketplace/featured` | BFF connected | P1 |
| `/marketplace/publish` | Marketplace publish draft | Marketplace service | `POST /api/v1/marketplace/templates` | Legacy API with fallback | P1 |
| `/marketplace/my-assets` | Marketplace feature service | Marketplace service | `GET /api/v1/marketplace` | Legacy API with fallback | P2 |
| `/marketplace/templates/[id]` | Marketplace feature service | Marketplace service | `GET /api/v1/marketplace/templates/:id` | Legacy API with fallback | P1 |
| `/workspace` | Workspace management hook | Workspace/BFF | `GET /workspace/overview`, `GET /api/v1/workspace` | Critical workspace metrics BFF connected; management fallback retained | P0 |
| `/workspace/projects` | Workspace management hook | Workspace service | `GET /api/v1/workspace` | Legacy API with fallback | P1 |
| `/workspace/teams` | Workspace management hook | Workspace service | `GET /api/v1/workspace` | Legacy API with fallback | P1 |
| `/workspace/settings` | Workspace management hook | Workspace service | `GET /api/v1/workspace` | Legacy API with fallback | P1 |
| `/workspace/audit` | Workspace management hook | Workspace service | `GET /api/v1/workspace` | Legacy API with fallback | P1 |
| `/workspace/organizations` | Workspace management hook | Workspace service | `GET /api/v1/workspace` | Legacy API with fallback | P2 |
| `/billing` | Billing dashboard from platform snapshot | `orchestration-bff-service` | `GET /workspace/overview` | Implemented and BFF connected | P0 |
| `/workflows/studio` | `UnifiedPlatformView` workflow graph | `orchestration-bff-service` | `GET /workspace/overview`, `GET /workflow/:id/full-context` | BFF connected for graph context | P0 |
| `/workflows/builder` | Visual workflow builder local state | `orchestration-bff-service` | `GET /workflow/:id/full-context`, generation API | Partially connected; builder interactions retain local draft state | P1 |
| `/agents` | `UnifiedPlatformView` agent registry | `orchestration-bff-service` | `GET /workspace/overview` | BFF connected | P0 |
| `/agents/live` | Observability live agents hook | Observability/BFF | `GET /api/v1/agents/live`, `GET /workspace/overview` | API connected with sample fallback | P1 |
| `/event-bus` | Runtime event stream | `orchestration-bff-service` realtime | `GET /workspace/overview`, `WS /realtime/ws` | BFF websocket connected | P0 |
| `/events` | Observability events hook | Observability service | `GET /api/v1/events` | API connected with sample fallback | P1 |
| `/executions` | Observability executions hook | Observability service | `GET /api/v1/executions` | API connected with sample fallback | P1 |
| `/executions/[id]` | Execution detail hook | `orchestration-bff-service` | `GET /execution/:id/full-trace` | Target endpoint identified; legacy detail fallback retained | P1 |
| `/traces` | Observability traces hook | Observability service/BFF | `GET /api/v1/traces`, `GET /execution/:id/full-trace` | API connected with sample fallback | P1 |
| `/analytics` | Runtime analytics hook | Observability service | `GET /api/v1/analytics/runtime` | API connected with sample fallback | P2 |
| `/analytics/runtime` | Runtime analytics widgets | Observability service | `GET /api/v1/analytics/runtime` | API connected with sample fallback | P2 |
| `/collaboration` | `UnifiedPlatformView` collaboration panel | `orchestration-bff-service` realtime | `WS /realtime/ws` | BFF websocket connected for shell events | P1 |
| `/memory-graph` | `UnifiedPlatformView` memory graph | `orchestration-bff-service` | `GET /workspace/overview`, `GET /copilot/context` | BFF connected for memory summary | P0 |
| `/memory` | Memory search component | Memory service/BFF | `GET /copilot/context` | Placeholder search UI; target endpoint identified | P1 |
| `/kubernetes` | Runtime workload snapshot | Runtime gateway | `GET /api/v1/platform/runtime` | API connected with fallback | P1 |
| `/deployments` | Runtime deployments snapshot | Runtime gateway | `GET /api/v1/platform/runtime` | API connected with fallback | P1 |
| `/approvals` | Platform approvals | `orchestration-bff-service`, authorization service | `GET /workspace/overview`, `POST /api/v1/approvals/:id` | BFF connected for list; legacy action fallback retained | P1 |
| `/governance` | Governance dashboard signals | `orchestration-bff-service` | `GET /workspace/overview` | BFF connected through platform snapshot | P1 |
| `/integrations` | Legacy sample API | Integration service | `GET /api/v1/integrations` | Legacy API with sample fallback | P2 |
| `/projects` | Legacy sample API | Workspace/project service | `GET /api/v1/projects` | Legacy API with sample fallback | P2 |
| `/projects/[projectId]/system-map` | Diagram/project system map | Workspace/project service | `GET /api/v1/projects/:id/system-map` | Existing page; integration target identified | P2 |
| `/email-intelligence` | Legacy sample API | Workflow/email service | `GET /api/v1/email-intelligence` | Legacy API with sample fallback | P2 |
| `/meetings` | Legacy sample API | Meeting intelligence service | `GET /api/v1/meetings` | Legacy API with sample fallback | P2 |
| `/settings` | Legacy sample API | Settings/auth service | `GET /api/v1/settings` | Legacy API with sample fallback | P2 |
| `/diagrams` | Diagram UI/state | Diagram service | `GET /api/v1/diagrams` | Existing local/API surface | P2 |
| `/diagrams/[id]` | Diagram detail UI/state | Diagram service | `GET /api/v1/diagrams/:id` | Existing local/API surface | P2 |
| `/demo/golden-path` | Golden path demo service | Demo API | `GET /api/v1/demo/golden-path` | Demo API connected with fallback | P2 |
| `/demo/executive` | Platform/runtime hooks | `orchestration-bff-service` | `GET /workspace/overview`, `WS /realtime/ws` | Implemented and BFF connected | P0 |
| `/login` | Auth form/local auth provider | Auth service | `POST /api/v1/auth/login` | Existing auth surface | P1 |
| `/register` | Auth form/local auth provider | Auth service | `POST /api/v1/auth/register` | Existing auth surface | P1 |

## Audit Summary

- Critical operating routes now resolve their platform context through `orchestration-bff-service`.
- Hardcoded/sample data remains only as offline local fallback for service downtime and secondary legacy routes.
- Remaining P1/P2 work is primarily deeper CRUD/action integration, not executive dashboard readiness.
