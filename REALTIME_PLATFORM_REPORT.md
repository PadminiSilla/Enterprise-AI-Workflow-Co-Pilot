# RC-3 Realtime Platform Report

Generated: 2026-06-08

## Scope Completed

- Updated the console realtime hook to prefer `orchestration-bff-service`.
- Added websocket URL resolution through `getBffWebSocketUrl()`.
- Connected frontend realtime cache invalidation for:
  - Workflow updates
  - Execution updates
  - Runtime status
  - Agent health
  - Event bus updates
  - Collaboration updates
  - Workspace snapshots
- BFF endpoint: `WS /realtime/ws`.

## Event Handling

| Event Type | Frontend Effect |
|---|---|
| `workspace.snapshot` | Invalidates platform and workspace queries |
| `workflow.updated` | Invalidates platform/runtime/observability queries |
| `execution.updated` | Invalidates platform/runtime/observability queries |
| `runtime.status` | Invalidates platform/runtime/observability queries |
| `agent.health` | Invalidates platform/runtime/observability queries |
| `event.bus` | Invalidates platform/runtime/observability queries |
| `collaboration.updated` | Invalidates platform/runtime/observability queries |
| `heartbeat` / `ack` | Adds platform notification |

## User Experience

- Realtime connection status is surfaced in platform notifications.
- Incoming BFF events trigger query refresh rather than manual page reload.
- The existing `ConsoleShell` realtime hook remains the single global connection point.

## Remaining Work

- Add richer typed event reducers for per-row optimistic updates.
- Route Copilot stream chunks into the chat transcript when the BFF stream payload shape is finalized.
