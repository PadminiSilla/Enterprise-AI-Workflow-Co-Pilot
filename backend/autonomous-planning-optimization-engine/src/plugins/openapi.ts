import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerOpenApi = fp(async function registerOpenApi(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Autonomous Planning and Optimization Engine API",
        description: "Self-improving workflow planning, optimization, simulation, scoring, repair, and recommendations.",
        version: "0.1.0"
      },
      tags: [
        { name: "planning", description: "Dynamic execution planning APIs" },
        { name: "optimization", description: "Workflow optimization and analytics APIs" },
        { name: "simulation", description: "Planning simulation APIs" },
        { name: "repair", description: "Self-healing workflow repair APIs" },
        { name: "recommendations", description: "Optimization recommendations" }
      ]
    }
  });

  await app.register(fastifySwaggerUi, {
    routePrefix: "/docs",
    staticCSP: true,
    uiConfig: { docExpansion: "list", deepLinking: true }
  });
});
