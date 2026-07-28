# Realtime Collaboration Service

Production-grade realtime collaboration engine for the Enterprise AI Workflow Platform.

## Purpose

Enables multiplayer workflow editing, shared Excalidraw diagrams, collaborative orchestration debugging, live approvals, shared comments, synchronized AI operations, and replayable collaboration sessions.

## Stack

- Node.js 20, TypeScript, Fastify
- `@fastify/websocket` and `ws`
- Yjs CRDT documents for conflict-free updates
- Redis pub/sub and presence state
- PostgreSQL rooms, history, snapshots, comments, approvals, replay sessions
- OpenAPI docs, Prometheus metrics, structured Pino logging, health probes, rate limiting

## APIs

- `POST /rooms`
- `GET /rooms/:id`
- `POST /rooms/:id/join`
- `POST /rooms/:id/leave`
- `GET /rooms/:id/presence`
- `GET /rooms/:id/history`
- `POST /rooms/:id/replay`
- `GET /rooms/:id/ws`

## WebSocket Events

JSON events:

- `cursor.move`
- `user.joined`
- `user.left`
- `comment.created`
- `approval.requested`
- `approval.completed`
- `presence.heartbeat`
- `sync.awareness`

Binary messages are treated as Yjs `document.update` payloads. The gateway applies the update to the room document, stores replayable history, and publishes it to Redis for fanout across service instances.

## Architecture

```text
src/
  collaboration/
    CollaborationEngine.ts
    ApprovalCoordinator.ts
  comments/CommentService.ts
  controllers/RoomController.ts
  history/
    CollaborationHistoryService.ts
    ReplaySessionManager.ts
  permissions/PermissionAwareSync.ts
  presence/
    PresenceManager.ts
    CursorTracker.ts
  rooms/RoomRepository.ts
  sync/YjsDocumentManager.ts
  websocket/WebSocketGateway.ts
  plugins/
  schemas/
  types/
```

## Core Flow

1. A room is created for a workflow, Excalidraw diagram, React Flow canvas, execution debugging session, or AI operation.
2. Users join via HTTP or WebSocket and presence is stored in Redis.
3. JSON collaboration events and binary Yjs updates are accepted over WebSocket.
4. `PermissionAwareSync` checks tenant boundaries and calls the authorization service when available.
5. Yjs updates are merged conflict-free, periodically snapshotted to PostgreSQL, and recorded in history.
6. Redis pub/sub broadcasts updates to every connected service instance.
7. History and replay sessions allow synchronized playback and audit reconstruction.

## Local Development

```bash
npm install
npm run db:migrate
npm run dev
```

Default URL: `http://localhost:8120`

Docs: `http://localhost:8120/docs`

Health probes:

- `GET /health`
- `GET /ready`
- `GET /metrics`

## Environment

Copy `.env.example` to `.env`.

```env
DATABASE_URL=postgresql://copilot:copilot@postgres:5432/copilot
REDIS_URL=redis://redis:6379
AUTHORIZATION_SERVICE_URL=http://authorization-service:8110
```

## Frontend Integration Notes

- Excalidraw: send scene changes as Yjs updates and cursors as `cursor.move`.
- React Flow: store nodes/edges in a Yjs map or array and transmit updates as binary messages.
- Execution Observability UI: use rooms with `resourceType=execution-debug`, comments, approvals, and replay sessions.

This service is intentionally ready for voice collaboration, AI pair orchestration, collaborative debugging, multiplayer copilots, enterprise approvals, and synchronized execution playback.
