import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Realtime Collaboration Service",
        description: "Multiplayer workflow, Excalidraw, debugging, comments, approvals, and CRDT sync APIs.",
        version: "0.1.0"
      },
      tags: [{ name: "collaboration", description: "Rooms, presence, history, and WebSocket sync" }]
    }
  });
  await app.register(fastifySwaggerUi, { routePrefix: "/docs", staticCSP: true, uiConfig: { docExpansion: "list", deepLinking: true } });
});
