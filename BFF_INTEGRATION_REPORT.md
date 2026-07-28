# RC-3 BFF Integration Report

Generated: 2026-06-08

## Scope Completed

- Added `frontend/apps/enterprise-console/app/services/bff-api.ts`.
- Connected Mission Control, Unified Platform View, Workflow Studio, Marketplace, Agents, Memory Graph, Governance, Approvals, Workspace overview, and Executive Demo to BFF-derived platform context.
- Updated `platform-api.ts` so `getPlatformSnapshot()` first calls `GET /workspace/overview`.
- Updated marketplace service so `GET /marketplace/featured` is the first data source for marketplace assets.
- Preserved existing legacy gateway calls and sample payloads as offline/local fallbacks only.

## BFF Endpoints Used

| Capability | Endpoint | Frontend Usage |
|---|---|---|
| Workspace overview | `GET /workspace/overview` | Primary adapter source for `PlatformSnapshot` |
| Marketplace data | `GET /marketplace/featured` | Primary marketplace catalog source |
| Execution traces | `GET /execution/:id/full-trace` | Target for execution detail and trace expansion |
| Workflow context | `GET /workflow/:id/full-context` | Target for Workflow Studio and builder hydration |
| Copilot context | `GET /copilot/context` | Target for Copilot memory/debug/recommendations |
| Copilot streaming | `POST /stream/copilot` | Target for streaming AI responses |

## Adapter Design

The BFF returns a workspace-oriented DTO. The enterprise console expects a broader `PlatformSnapshot`. The new adapter maps:

- `tenant` and `metrics` into the dashboard tenant and workflow KPI model.
- `workflows[0].graph.nodes/edges` into workflow graph nodes and edges.
- `agents`, `approvals`, `marketplace`, and `serviceHealth` into the product surfaces.
- BFF memory/recommendation context into memory graph, trace, and optimization panels where available.

## Connection Status

- P0 route context: Connected.
- Marketplace featured data: Connected.
- Realtime BFF websocket URL resolution: Connected.
- Legacy route APIs: Retained for secondary surfaces and backward compatibility.

## Fallback Policy

Fallback sample data remains intentionally available for local development and service outage resilience. No critical route depends exclusively on sample data after RC-3 integration.
