import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Workflow Runtime Engine API",
        description: "Executes compiled workflows and coordinates AI agents dynamically.",
        version: "0.1.0"
      },
      tags: [{ name: "workflow-runtime", description: "Workflow execution APIs" }]
    }
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: { docExpansion: "list", deepLinking: true }
  });
});
