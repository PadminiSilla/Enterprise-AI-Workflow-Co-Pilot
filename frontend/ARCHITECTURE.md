# Frontend Architecture - Enterprise Console

The primary product frontend lives in `frontend/apps/enterprise-console`. It is a Next.js App Router application built with TypeScript, TailwindCSS, React Query, Zustand, React Flow, Excalidraw, D3-oriented visualizations, Recharts, and WebSocket clients.

## Product Surfaces

- `/dashboard`: tenant operating workspace with workflow, copilot, memory, marketplace, governance, approvals, agents, and collaboration context.
- `/workflows/builder`: drag-and-drop React Flow workflow builder with AI generation, node inspection, approval gates, optimization actions, and runtime-ready graph state.
- `/copilot`: AI copilot workspace for workflow generation, reasoning traces, and debugging.
- `/copilot/workflows`, `/copilot/debug`, `/copilot/memory`, `/copilot/agents`, `/copilot/recommendations`: focused copilot workbenches for natural-language workflow generation, replay-aware debugging, semantic retrieval, multi-agent coordination, and planning recommendations.
- `/memory`: semantic memory search backed by the knowledge graph service.
- `/marketplace`: governed workflow template discovery.
- `/marketplace/workflows`, `/marketplace/agents`, `/marketplace/templates/[id]`, `/marketplace/publish`, `/marketplace/my-assets`: workflow template marketplace, agent packages, template previews, publishing, dependency graphs, versioning, usage analytics, and private/team asset management.
- `/governance`: policy, RBAC, audit, model, data, and workflow control posture.
- `/approvals`: human approval queue for privileged workflow actions.
- `/agents` and `/agents/live`: agent registry, monitoring, queue depth, cost, latency, and health.
- `/executions`, `/events`, `/traces`, `/analytics/runtime`: runtime observability, replay debugging, orchestration events, and execution analytics.
- `/diagrams`: Excalidraw-powered diagram generation and editing through the diagram-agent service.

## Application Layers

- `app/components`: reusable shell, topbar, sidebar, primitives, observability widgets, Excalidraw editor, and shared UI controls.
- `app/features`: product feature modules organized by domain (`workflow-builder`, `copilot`, `memory`, `marketplace`, `governance`, `approvals`, `agents`, `workspace`, `collaboration`).
- `app/features/copilot`: production copilot module with `components`, `chat`, `memory`, `recommendations`, `debugging`, `agents`, `hooks`, `services`, `store`, `types`, `websocket`, and `streaming` boundaries.
- `app/features/marketplace`: production marketplace module with `components`, `templates`, `agents`, `recommendations`, `analytics`, `publishing`, `search`, `hooks`, `services`, `store`, and `types` boundaries.
- `app/hooks`: React Query hooks and websocket subscription hooks.
- `app/services`: typed integration clients for platform snapshot, workflow generation, optimization, approvals, and observability APIs.
- `app/store`: Zustand stores for workspace selection, builder state, notifications, observability state, and diagram state.
- `app/types`: shared platform and observability contracts.
- `app/websocket`: websocket client factories for platform and observability streams.
- `app/visualization`: reusable graph/timeline visualization modules.

## Data And Realtime

React Query owns server state and cache invalidation. Zustand owns local interaction state such as selected workflow nodes, replay cursors, tenant/workflow context, prompts, notifications, and diagram drafts.

API calls inject `authorization` and `x-tenant-id` headers when present. Current clients gracefully fall back to sample data so the console remains usable in local development before all backend services are running.

WebSocket channels are split by concern:

- Platform socket: workflow updates, agent updates, approvals, traces, and recommendations.
- Observability socket: execution events, replay state, trace events, and live orchestration debugging.

## UI System

The console uses a dark enterprise theme with compact navigation, dense dashboards, 8px panel radii for product surfaces, icon-forward controls, and responsive grids. Shared primitives live in `app/components/platform/PlatformPrimitives.tsx`; lower-level controls live in `app/components/ui`.

## Backend Alignment

The frontend is shaped around these service boundaries:

- `workflow-runtime-engine`: executions, replay, live debugging.
- `universal-event-bus-service`: event streams and correlation.
- `agent-registry-service`: agent inventory and runtime health.
- `authorization-service` and `auth-service`: tenant-aware RBAC and identity.
- `realtime-collaboration-service`: presence, comments, cursors, approvals, collaborative editing.
- `ai-memory-knowledge-graph-service`: semantic memory search and reasoning context.
- `autonomous-planning-optimization-engine`: workflow optimization recommendations.
- `workflow-compiler-service`: graph validation and executable workflow compilation.
- `diagram-agent-service`: Excalidraw diagram generation and conversion.

Marketplace integrations use the Fastify API gateway under `/api/v1/marketplace`, `/api/v1/marketplace/templates/:id/import`, and `/api/v1/marketplace/templates/:id/deploy`, with local fallback data for offline development.

## Verification

Run from the repository root:

```bash
npm install
npm --workspace enterprise-console run lint
npm --workspace enterprise-console run build
```

If registry TLS fails with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, fix the local npm certificate chain or registry configuration before retrying dependency installation.
