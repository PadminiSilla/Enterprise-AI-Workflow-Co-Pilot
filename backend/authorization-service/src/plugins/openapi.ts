import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Enterprise Authorization Service",
        description: "RBAC, ABAC, tenant isolation, and orchestration governance APIs.",
        version: "0.1.0"
      },
      components: {
        securitySchemes: {
          bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT or scoped API token" }
        }
      },
      tags: [
        { name: "authorization", description: "Authorization decisions and policy management" },
        { name: "tokens", description: "Scoped API tokens" }
      ]
    }
  });
  await app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: { docExpansion: "list", deepLinking: true }
  });
});
