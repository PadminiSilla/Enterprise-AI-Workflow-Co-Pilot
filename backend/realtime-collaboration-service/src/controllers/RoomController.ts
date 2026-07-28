import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { CollaborationEngine } from "../collaboration/CollaborationEngine";
import { ReplaySessionManager } from "../history/ReplaySessionManager";
import { createRoomSchema, joinRoomSchema, parseBody } from "../schemas/collaborationSchemas";

export class RoomController {
  constructor(private readonly engine: CollaborationEngine, private readonly replay = new ReplaySessionManager()) {}

  register(app: FastifyInstance) {
    app.post("/rooms", this.createRoom.bind(this));
    app.get("/rooms/:id", this.getRoom.bind(this));
    app.post("/rooms/:id/join", this.joinRoom.bind(this));
    app.post("/rooms/:id/leave", this.leaveRoom.bind(this));
    app.get("/rooms/:id/presence", this.presence.bind(this));
    app.get("/rooms/:id/history", this.history.bind(this));
    app.post("/rooms/:id/replay", this.replaySession.bind(this));
  }

  async createRoom(request: FastifyRequest, reply: FastifyReply) {
    const actor = request.actor ?? actorFromRequest(request);
    const body = parseBody(createRoomSchema, request.body);
    const room = await this.engine.rooms.create({ ...body, createdBy: actor.id });
    reply.status(201).send({ success: true, data: { room } });
  }

  async getRoom(request: FastifyRequest, reply: FastifyReply) {
    const room = await this.engine.rooms.get((request.params as { id: string }).id);
    if (!room) return reply.status(404).send({ success: false, error: { code: "ROOM_NOT_FOUND", message: "Room not found" } });
    reply.send({ success: true, data: { room } });
  }

  async joinRoom(request: FastifyRequest, reply: FastifyReply) {
    const roomId = (request.params as { id: string }).id;
    const body = parseBody(joinRoomSchema, request.body);
    await this.engine.rooms.join({ roomId, ...body });
    const presence = await this.engine.presence.join(roomId, { userId: body.userId, displayName: body.displayName });
    reply.send({ success: true, data: { presence } });
  }

  async leaveRoom(request: FastifyRequest, reply: FastifyReply) {
    const roomId = (request.params as { id: string }).id;
    const actor = request.actor ?? actorFromRequest(request);
    await this.engine.rooms.leave(roomId, actor.id);
    await this.engine.presence.leave(roomId, actor.id);
    reply.send({ success: true, data: { left: true } });
  }

  async presence(request: FastifyRequest, reply: FastifyReply) {
    reply.send({ success: true, data: { presence: await this.engine.presence.list((request.params as { id: string }).id) } });
  }

  async history(request: FastifyRequest, reply: FastifyReply) {
    const query = request.query as { limit?: string };
    reply.send({
      success: true,
      data: { history: await this.engine.history.list((request.params as { id: string }).id, Number(query.limit ?? 200)) }
    });
  }

  async replaySession(request: FastifyRequest, reply: FastifyReply) {
    const roomId = (request.params as { id: string }).id;
    const room = await this.engine.rooms.get(roomId);
    if (!room) return reply.status(404).send({ success: false, error: { code: "ROOM_NOT_FOUND", message: "Room not found" } });
    const actor = request.actor ?? actorFromRequest(request);
    const query = request.query as { fromSequence?: string; toSequence?: string };
    const replay = await this.replay.create({
      roomId,
      tenantId: room.tenantId,
      createdBy: actor.id,
      fromSequence: query.fromSequence ? Number(query.fromSequence) : undefined,
      toSequence: query.toSequence ? Number(query.toSequence) : undefined
    });
    reply.status(201).send({ success: true, data: replay });
  }
}

function actorFromRequest(request: FastifyRequest) {
  return {
    id: (request.headers["x-user-id"] as string | undefined) ?? "anonymous",
    tenantId: (request.headers["x-tenant-id"] as string | undefined) ?? "default",
    displayName: request.headers["x-user-name"] as string | undefined,
    roles: String(request.headers["x-user-roles"] ?? "")
      .split(",")
      .map((role) => role.trim())
      .filter(Boolean)
  };
}
