import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Agent Registry Service API",
        description: "Dynamic discovery, health monitoring, and capability routing for AI agents.",
        version: "0.1.0"
      },
      tags: [{ name: "agent-registry", description: "Agent registration and routing" }]
    }
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: { docExpansion: "list", deepLinking: true }
  });
});
