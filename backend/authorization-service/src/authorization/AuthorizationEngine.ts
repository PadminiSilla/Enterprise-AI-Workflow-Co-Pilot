import { SpanStatusCode, trace } from "@opentelemetry/api";
import { config } from "../config";
import { AuditTrailService } from "../audit/AuditTrailService";
import { AuthorizationRepository } from "../repositories/AuthorizationRepository";
import { getRedis } from "../repositories/RedisClient";
import type { AuthorizationDecision, AuthorizationRequest, PolicyRecord } from "../types";
import { PolicyEvaluator } from "../policies/PolicyEvaluator";
import { PermissionResolver } from "./PermissionResolver";
import { ResourceOwnershipManager } from "./ResourceOwnershipManager";
import { TenantBoundaryGuard } from "./TenantBoundaryGuard";

export class AuthorizationEngine {
  private repository = new AuthorizationRepository();
  private permissions = new PermissionResolver();
  private ownership = new ResourceOwnershipManager();
  private evaluator = new PolicyEvaluator();
  private tracer = trace.getTracer("authorization-service");

  async authorize(input: AuthorizationRequest): Promise<AuthorizationDecision> {
    return this.tracer.startActiveSpan("AuthorizationEngine.authorize", async (span) => {
      try {
        const request = { ...input, resource: await this.ownership.hydrate(input.resource) };
        const tenantBoundary = TenantBoundaryGuard.assert(request);
        if (!tenantBoundary.allowed) return this.auditAndReturn(request, deny(tenantBoundary.reason));

        const resolvedPermissions = await this.permissions.resolve(request);
        const permissionAllowed = permissionMatches(resolvedPermissions, request.resource.type, request.action);
        const policies = await this.policiesForTenant(request.tenantId);

        const matchedPolicyIds: string[] = [];
        for (const policy of policies) {
          const match = this.evaluator.evaluate(policy, request);
          if (!match.matched) continue;
          matchedPolicyIds.push(policy.id);
          if (policy.effect === "deny") {
            return this.auditAndReturn(request, {
              ...deny(`explicit_deny:${policy.name}`),
              matchedPolicyIds,
              resolvedPermissions
            });
          }
          if (policy.effect === "allow") {
            return this.auditAndReturn(request, {
              ...allow(`policy_allow:${policy.name}`),
              matchedPolicyIds,
              resolvedPermissions
            });
          }
        }

        const decision = permissionAllowed
          ? { ...allow("permission_allow"), resolvedPermissions, matchedPolicyIds }
          : { ...deny("no_matching_permission_or_policy"), resolvedPermissions, matchedPolicyIds };
        return this.auditAndReturn(request, decision);
      } catch (error) {
        span.recordException(error as Error);
        span.setStatus({ code: SpanStatusCode.ERROR });
        throw error;
      } finally {
        span.end();
      }
    });
  }

  private async policiesForTenant(tenantId: string) {
    const cacheKey = `authz:policies:${tenantId}`;
    const cached = await getRedis().get(cacheKey);
    if (cached) return JSON.parse(cached) as PolicyRecord[];
    const policies = await this.repository.listPolicies(tenantId);
    await getRedis().set(cacheKey, JSON.stringify(policies), "EX", config.POLICY_CACHE_TTL_SECONDS);
    return policies;
  }

  private async auditAndReturn(request: AuthorizationRequest, decision: AuthorizationDecision) {
    await AuditTrailService.recordAuthorization(request, decision);
    return decision;
  }
}

function allow(reason: string): AuthorizationDecision {
  return { decision: "allow", allowed: true, reason, matchedPolicyIds: [], resolvedPermissions: [], obligations: [] };
}

function deny(reason: string): AuthorizationDecision {
  return { decision: "deny", allowed: false, reason, matchedPolicyIds: [], resolvedPermissions: [], obligations: [] };
}

function permissionMatches(permissions: string[], resource: string, action: string) {
  return permissions.some((permission) => {
    const [permResource, permAction] = permission.split(":");
    return (permResource === resource || permResource === "*") && (permAction === action || permAction === "*");
  });
}
