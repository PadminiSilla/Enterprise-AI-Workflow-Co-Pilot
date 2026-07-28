import websocket from "@fastify/websocket";
import type { FastifyInstance } from "fastify";
import type { WebSocket } from "ws";
import type { WorkspaceAggregator } from "../aggregation/WorkspaceAggregator";
import { TenantWorkspaceResolver } from "../context/TenantWorkspaceResolver";
import type { RealtimeEnvelope } from "../types";

export class UnifiedRealtimeGateway {
  private readonly resolver = new TenantWorkspaceResolver();
  private readonly sockets = new Set<WebSocket>();

  constructor(private readonly workspaceAggregator: WorkspaceAggregator) {}

  async register(app: FastifyInstance) {
    await app.register(websocket);
    app.get("/realtime/ws", { websocket: true }, async (connection, request) => {
      const context = this.resolver.fromRequest(request);
      this.sockets.add(connection.socket);
      connection.socket.send(JSON.stringify(this.envelope("workspace.snapshot", context.tenantId, context.correlationId, await this.workspaceAggregator.overview(context))));

      const interval = setInterval(() => {
        if (connection.socket.readyState === connection.socket.OPEN) {
          connection.socket.send(JSON.stringify(this.envelope("heartbeat", context.tenantId, context.correlationId, { service: "orchestration-bff-service" })));
        }
      }, 15000);

      connection.socket.on("message", (message) => {
        const payload = safeJson(message.toString());
        connection.socket.send(JSON.stringify(this.envelope("ack", context.tenantId, context.correlationId, payload)));
      });
      connection.socket.on("close", () => {
        clearInterval(interval);
        this.sockets.delete(connection.socket);
      });
    });
  }

  broadcast(event: RealtimeEnvelope) {
    for (const socket of this.sockets) {
      if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(event));
    }
  }

  private envelope(type: string, tenantId: string, correlationId: string, payload: unknown): RealtimeEnvelope {
    return { type, tenantId, correlationId, payload, timestamp: new Date().toISOString() };
  }
}

function safeJson(value: string) {
  try {
    return JSON.parse(value);
  } catch {
    return { raw: value };
  }
}
