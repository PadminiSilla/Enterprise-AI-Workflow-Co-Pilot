export type RoomResourceType = "workflow" | "excalidraw" | "react-flow" | "execution-debug" | "agent-operation";

export type CollaborationEventType =
  | "cursor.move"
  | "document.update"
  | "user.joined"
  | "user.left"
  | "comment.created"
  | "approval.requested"
  | "approval.completed"
  | "presence.heartbeat"
  | "sync.state"
  | "sync.awareness";

export interface CollaborationUser {
  id: string;
  tenantId: string;
  displayName?: string;
  roles?: string[];
}

export interface CollaborationRoom {
  id: string;
  tenantId: string;
  resourceType: RoomResourceType | string;
  resourceId: string;
  name: string;
  status: string;
  metadata: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PresenceState {
  roomId: string;
  userId: string;
  displayName?: string;
  cursor?: CursorState;
  selection?: Record<string, unknown>;
  status: "online" | "idle" | "offline";
  lastSeenAt: string;
}

export interface CursorState {
  x: number;
  y: number;
  viewport?: Record<string, unknown>;
  target?: string;
}

export interface WebSocketEnvelope<T = unknown> {
  type: CollaborationEventType;
  roomId: string;
  tenantId: string;
  user: CollaborationUser;
  payload: T;
  correlationId?: string;
  timestamp?: string;
}

export interface HistoryEvent {
  id: string;
  roomId: string;
  tenantId: string;
  actorId: string;
  eventType: string;
  payload: Record<string, unknown>;
  sequence: string;
  createdAt: string;
}

declare module "fastify" {
  interface FastifyRequest {
    actor?: CollaborationUser;
    metricsEndTimer?: (labels?: Record<string, string>) => number;
  }
}
