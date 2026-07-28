import websocket from "@fastify/websocket";
import type { FastifyInstance } from "fastify";
import type WebSocket from "ws";
import { CollaborationEngine } from "../collaboration/CollaborationEngine";
import { metrics } from "../plugins/metrics";
import { createRedisSubscriber, getRedis } from "../repositories/RedisClient";
import type { CollaborationUser, WebSocketEnvelope } from "../types";

export class WebSocketGateway {
  constructor(private readonly engine: CollaborationEngine) {}

  async register(app: FastifyInstance) {
    await app.register(websocket);

    app.get("/rooms/:id/ws", { websocket: true }, async (connection, request) => {
      const roomId = (request.params as { id: string }).id;
      const room = await this.engine.rooms.get(roomId);
      if (!room) {
        connection.socket.close(4404, "room_not_found");
        return;
      }

      const user = userFromRequest(request, room.tenantId);
      const subscriber = createRedisSubscriber();
      const channel = this.channel(roomId);
      await subscriber.subscribe(channel);
      subscriber.on("message", (_channel, message) => {
        if (connection.socket.readyState === connection.socket.OPEN) connection.socket.send(message);
      });

      await this.engine.presence.join(roomId, { userId: user.id, displayName: user.displayName });
      await this.publish({
        type: "user.joined",
        roomId,
        tenantId: room.tenantId,
        user,
        payload: { userId: user.id, displayName: user.displayName }
      });

      await this.engine.docs.get(roomId, room.tenantId);
      const state = this.engine.docs.encodeState(roomId);
      if (state.length) connection.socket.send(state);

      connection.socket.on("message", (message, isBinary) => {
        void this.onMessage(connection.socket, roomId, room.tenantId, user, message, isBinary);
      });
      connection.socket.on("close", () => {
        void subscriber.quit();
        void this.engine.presence.leave(roomId, user.id);
        void this.publish({
          type: "user.left",
          roomId,
          tenantId: room.tenantId,
          user,
          payload: { userId: user.id }
        });
      });
    });
  }

  private async onMessage(socket: WebSocket, roomId: string, tenantId: string, user: CollaborationUser, message: WebSocket.RawData, isBinary: boolean) {
    if (isBinary) {
      const update = new Uint8Array(Buffer.concat(Array.isArray(message) ? message : [message as Buffer]));
      const event = await this.engine.handle({ type: "document.update", roomId, tenantId, user, payload: { bytes: update.length } }, update);
      metrics.wsMessages?.inc({ type: "document.update" });
      await this.publish(event, update);
      return;
    }

    const envelope = JSON.parse(message.toString()) as WebSocketEnvelope;
    const event = await this.engine.handle({ ...envelope, roomId, tenantId, user, timestamp: new Date().toISOString() });
    metrics.wsMessages?.inc({ type: event.type });
    await this.publish(event);
    if (socket.readyState === socket.OPEN) socket.send(JSON.stringify({ type: "ack", correlationId: envelope.correlationId, roomId, tenantId }));
  }

  private async publish(event: WebSocketEnvelope, binary?: Uint8Array) {
    const payload = binary ? Buffer.from(binary).toString("base64") : undefined;
    await getRedis().publish(this.channel(event.roomId), JSON.stringify({ ...event, binary: payload, timestamp: event.timestamp ?? new Date().toISOString() }));
  }

  private channel(roomId: string) {
    return `collaboration:room:${roomId}`;
  }
}

function userFromRequest(request: { query: unknown; headers: Record<string, unknown> }, tenantId: string): CollaborationUser {
  const query = request.query as Record<string, string | undefined>;
  return {
    id: query.userId ?? (request.headers["x-user-id"] as string | undefined) ?? "anonymous",
    tenantId: query.tenantId ?? (request.headers["x-tenant-id"] as string | undefined) ?? tenantId,
    displayName: query.displayName ?? (request.headers["x-user-name"] as string | undefined),
    roles: String(query.roles ?? request.headers["x-user-roles"] ?? "")
      .split(",")
      .map((role) => role.trim())
      .filter(Boolean)
  };
}
