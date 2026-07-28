import websocket from "@fastify/websocket";
import type { FastifyInstance } from "fastify";
import type { EventSubscriber } from "../subscriptions/EventSubscriber";
import type { PlatformEvent } from "../types/event";

export class WebSocketGateway {
  constructor(private readonly subscriber: EventSubscriber) {}

  async register(app: FastifyInstance): Promise<void> {
    await app.register(websocket);

    app.get("/stream/ws", { websocket: true }, (connection, request) => {
      const query = request.query as Record<string, string | undefined>;
      const tenantId = query.tenantId ?? "global";
      const subscription = this.subscriber.create({
        tenantId,
        filters: {
          type: query.type,
          source: query.source,
          correlationId: query.correlationId,
          subject: query.subject
        },
        delivery: { mode: "websocket" }
      });

      const unsubscribe = this.subscriber.onEvent((event: PlatformEvent, candidate) => {
        if (candidate.subscriptionId === subscription.subscriptionId) {
          connection.socket.send(JSON.stringify(event));
        }
      });

      connection.socket.send(JSON.stringify({ type: "subscription.created", subscriptionId: subscription.subscriptionId }));
      connection.socket.on("close", unsubscribe);
    });
  }
}
