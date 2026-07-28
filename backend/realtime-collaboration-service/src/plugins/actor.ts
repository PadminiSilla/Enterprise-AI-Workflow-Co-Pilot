import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";

export const registerActor = fp(async function registerActor(app: FastifyInstance) {
  app.addHook("preHandler", async (request) => {
    const roles = String(request.headers["x-user-roles"] ?? "")
      .split(",")
      .map((role) => role.trim())
      .filter(Boolean);
    request.actor = {
      id: (request.headers["x-user-id"] as string | undefined) ?? "anonymous",
      tenantId: (request.headers["x-tenant-id"] as string | undefined) ?? "default",
      displayName: request.headers["x-user-name"] as string | undefined,
      roles
    };
  });
});
