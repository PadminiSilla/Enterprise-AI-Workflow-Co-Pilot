import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "AI Memory and Knowledge Graph Service",
        description: "Persistent organizational memory, semantic retrieval, and knowledge graph APIs.",
        version: "0.1.0"
      },
      tags: [
        { name: "memory", description: "Memory storage, search, summarization, and context assembly" },
        { name: "graph", description: "Knowledge graph relationships and connections" }
      ]
    }
  });
  await app.register(fastifySwaggerUi, { routePrefix: "/docs", staticCSP: true, uiConfig: { docExpansion: "list", deepLinking: true } });
});
