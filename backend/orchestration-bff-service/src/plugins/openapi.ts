import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Orchestration BFF API",
        description: "Unified frontend orchestration layer for workspace, workflow, copilot, marketplace, replay, and realtime aggregation.",
        version: "0.1.0"
      },
      tags: [
        { name: "workspace", description: "Tenant workspace aggregation" },
        { name: "workflow", description: "Workflow hydration" },
        { name: "execution", description: "Trace and replay aggregation" },
        { name: "copilot", description: "Copilot context and streaming" },
        { name: "marketplace", description: "Marketplace aggregation" },
        { name: "realtime", description: "Unified websocket gateway" }
      ]
    }
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: { docExpansion: "list", deepLinking: true }
  });
});
