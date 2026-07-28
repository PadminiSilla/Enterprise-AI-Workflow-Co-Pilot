import { trace } from "@opentelemetry/api";
import { ApprovalCoordinator } from "./ApprovalCoordinator";
import { CommentService } from "../comments/CommentService";
import { CollaborationHistoryService } from "../history/CollaborationHistoryService";
import { PermissionAwareSync } from "../permissions/PermissionAwareSync";
import { CursorTracker } from "../presence/CursorTracker";
import { PresenceManager } from "../presence/PresenceManager";
import { RoomRepository } from "../rooms/RoomRepository";
import { YjsDocumentManager } from "../sync/YjsDocumentManager";
import type { CursorState, WebSocketEnvelope } from "../types";

export class CollaborationEngine {
  private tracer = trace.getTracer("realtime-collaboration-service");

  constructor(
    readonly rooms = new RoomRepository(),
    readonly presence = new PresenceManager(),
    readonly docs = new YjsDocumentManager(),
    readonly history = new CollaborationHistoryService(),
    readonly comments = new CommentService(),
    readonly approvals = new ApprovalCoordinator(),
    readonly permissions = new PermissionAwareSync(),
    readonly cursors = new CursorTracker()
  ) {}

  async handle(event: WebSocketEnvelope, yUpdate?: Uint8Array) {
    return this.tracer.startActiveSpan(`collaboration.${event.type}`, async (span) => {
      try {
        const room = await this.rooms.get(event.roomId);
        if (!room) throw new Error("room_not_found");
        const permission = await this.permissions.assertCan(room, event.user, event.type === "cursor.move" ? "read" : "write");
        if (!permission.allowed) throw new Error(permission.reason);

        if (event.type === "cursor.move") await this.cursors.move(event.roomId, event.user.id, event.payload as CursorState);
        if (event.type === "document.update" && yUpdate) await this.docs.applyUpdate(event.roomId, event.tenantId, yUpdate);
        if (event.type === "comment.created") {
          const payload = event.payload as { body: string; anchor?: Record<string, unknown> };
          event.payload = await this.comments.create({
            roomId: event.roomId,
            tenantId: event.tenantId,
            actorId: event.user.id,
            body: payload.body,
            anchor: payload.anchor ?? {}
          });
        }
        if (event.type === "approval.requested") {
          const payload = event.payload as { subject?: Record<string, unknown>; approverId?: string };
          event.payload = await this.approvals.request({
            roomId: event.roomId,
            tenantId: event.tenantId,
            requesterId: event.user.id,
            approverId: payload.approverId,
            subject: payload.subject ?? {}
          });
        }
        if (event.type === "approval.completed") {
          const payload = event.payload as { approvalId: string; approved: boolean; decisionNote?: string };
          event.payload = await this.approvals.complete({
            approvalId: payload.approvalId,
            approved: payload.approved,
            approverId: event.user.id,
            decisionNote: payload.decisionNote
          });
        }

        await this.history.append(event, yUpdate);
        return event;
      } finally {
        span.end();
      }
    });
  }
}
