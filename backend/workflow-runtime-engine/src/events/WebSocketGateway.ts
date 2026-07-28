import type { FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import IORedis from "ioredis";
import { config } from "../config";
import type { ExecutionRepository } from "../repositories/ExecutionRepository";
import type { EventBus } from "./EventBus";

export class WebSocketGateway {
  constructor(
    private readonly eventBus: EventBus,
    private readonly repository: ExecutionRepository,
    private readonly redisUrl = config.REDIS_URL
  ) {}

  async register(app: FastifyInstance): Promise<void> {
    await app.register(websocket);

    app.get("/execution/:id/events/ws", { websocket: true }, async (connection, request) => {
      const executionId = (request.params as { id: string }).id;
      const subscriber = new IORedis(this.redisUrl, { maxRetriesPerRequest: null });

      for (const event of await this.repository.listEvents(executionId)) {
        connection.socket.send(JSON.stringify(event));
      }

      await subscriber.subscribe(this.eventBus.channel(executionId));
      subscriber.on("message", (_channel, message) => connection.socket.send(message));
      connection.socket.on("close", () => void subscriber.quit());
    });
  }
}
