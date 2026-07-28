import { pool } from "../repositories/PostgresClient";
import { id } from "../utils/id";
import type { AuthorizationDecision, AuthorizationRequest } from "../types";

export class AuditTrailService {
  static async recordAuthorization(request: AuthorizationRequest, decision: AuthorizationDecision) {
    await this.record({
      tenantId: request.tenantId,
      actorId: request.subject.id,
      actorType: request.subject.type,
      action: `authorize.${request.action}`,
      resourceType: request.resource.type,
      resourceId: request.resource.id,
      decision: decision.decision,
      reason: decision.reason,
      correlationId: request.context?.correlationId,
      ipAddress: request.context?.ipAddress,
      userAgent: request.context?.userAgent,
      details: {
        matchedPolicyIds: decision.matchedPolicyIds,
        resolvedPermissions: decision.resolvedPermissions
      }
    });
  }

  static async record(input: {
    tenantId: string;
    actorId?: string;
    actorType?: string;
    action: string;
    resourceType?: string;
    resourceId?: string;
    decision?: string;
    reason?: string;
    correlationId?: string;
    ipAddress?: string;
    userAgent?: string;
    details?: Record<string, unknown>;
  }) {
    await pool.query(
      `INSERT INTO authz_audit_trails
       (id, tenant_id, actor_id, actor_type, action, resource_type, resource_id, decision, reason, correlation_id, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb)`,
      [
        id("audit"),
        input.tenantId,
        input.actorId ?? null,
        input.actorType ?? null,
        input.action,
        input.resourceType ?? null,
        input.resourceId ?? null,
        input.decision ?? null,
        input.reason ?? null,
        input.correlationId ?? null,
        input.ipAddress ?? null,
        input.userAgent ?? null,
        JSON.stringify(input.details ?? {})
      ]
    );
  }
}
