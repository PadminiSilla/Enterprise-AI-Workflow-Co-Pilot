import type { FastifyReply, FastifyRequest } from "fastify";
import { AuthorizationEngine } from "../authorization/AuthorizationEngine";

const engine = new AuthorizationEngine();

export function requireAuthorization(resourceType: string, action: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const actor = request.authzActor;
    if (!actor) return reply.code(401).send({ success: false, error: { code: "INVALID_TOKEN", message: "Authentication required" } });

    const params = request.params as Record<string, string | undefined>;
    const tenantId = params.tenantId ?? actor.tenantId;
    const decision = await engine.authorize({
      tenantId,
      subject: actor,
      action,
      resource: {
        type: resourceType,
        id: params.resourceId ?? params.id,
        tenantId
      },
      context: {
        correlationId: request.id,
        ipAddress: request.ip,
        userAgent: Array.isArray(request.headers["user-agent"])
          ? request.headers["user-agent"].join(",")
          : request.headers["user-agent"]
      }
    });

    if (!decision.allowed) {
      return reply.code(403).send({ success: false, error: { code: "PERMISSION_DENIED", message: decision.reason } });
    }
  };
}
