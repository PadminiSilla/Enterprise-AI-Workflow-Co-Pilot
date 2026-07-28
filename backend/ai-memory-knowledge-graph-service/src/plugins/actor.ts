import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerActor = fp(async function registerActor(app: FastifyInstance) {
  app.addHook("preHandler", async (request) => {
    request.actorId = (request.headers["x-user-id"] as string | undefined) ?? (request.headers["x-service-id"] as string | undefined);
  });
});
