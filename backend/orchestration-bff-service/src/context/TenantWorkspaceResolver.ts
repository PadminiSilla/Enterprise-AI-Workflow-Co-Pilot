import type { FastifyRequest } from "fastify";
import type { TenantContext } from "../types";
import { BffError } from "../utils/errors";

export class TenantWorkspaceResolver {
  fromRequest(request: FastifyRequest): TenantContext {
    const headers = request.headers;
    const tenantId = String(headers["x-tenant-id"] ?? "").trim();
    const userId = String(headers["x-user-id"] ?? "").trim();
    if (!tenantId) throw new BffError("Missing x-tenant-id header.", 400, "MISSING_TENANT_CONTEXT");
    if (!userId) throw new BffError("Missing x-user-id header.", 401, "MISSING_USER_CONTEXT");

    const roles = String(headers["x-user-roles"] ?? "")
      .split(",")
      .map((role) => role.trim())
      .filter(Boolean);

    return {
      tenantId,
      userId,
      roles,
      correlationId: String(headers["x-correlation-id"] ?? request.id)
    };
  }
}
