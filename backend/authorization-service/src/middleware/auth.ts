import fastifyJwt from "@fastify/jwt";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { config } from "../config";
import { ApiTokenManager } from "../tokens/ApiTokenManager";
import type { AuthSubject } from "../types";

export const registerAuth = fp(async function registerAuth(app: FastifyInstance) {
  await app.register(fastifyJwt, { secret: config.JWT_SECRET });

  app.decorate("authenticate", async (request: FastifyRequest, reply: FastifyReply) => {
    const apiToken = request.headers.authorization?.match(/^Bearer\s+(eawp_.+)$/)?.[1];
    if (apiToken) {
      const token = await ApiTokenManager.authenticate(apiToken);
      if (!token) return reply.code(401).send({ success: false, error: { code: "INVALID_TOKEN", message: "Invalid API token" } });
      request.authzActor = {
        id: token.subject_id,
        type: "api_token",
        tenantId: token.tenant_id,
        roles: [],
        permissions: token.scopes
      };
      return;
    }

    try {
      const payload = await request.jwtVerify<{
        sub: string;
        tenantId: string;
        email?: string;
        roles?: string[];
        permissions?: string[];
      }>({ issuer: config.JWT_ISSUER, audience: config.JWT_AUDIENCE } as any);

      request.authzActor = {
        id: payload.sub,
        type: "user",
        tenantId: payload.tenantId,
        roles: payload.roles ?? [],
        permissions: payload.permissions ?? [],
        attributes: { email: payload.email }
      } satisfies AuthSubject;
    } catch {
      reply.code(401).send({ success: false, error: { code: "INVALID_TOKEN", message: "Authentication required" } });
    }
  });
});

declare module "fastify" {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}
