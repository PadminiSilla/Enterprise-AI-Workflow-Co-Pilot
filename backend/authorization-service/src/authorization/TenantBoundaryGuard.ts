import type { AuthorizationRequest } from "../types";

export class TenantBoundaryGuard {
  static assert(request: AuthorizationRequest) {
    if (request.tenantId !== request.subject.tenantId) {
      return { allowed: false, reason: "subject_tenant_mismatch" };
    }
    if (request.tenantId !== request.resource.tenantId) {
      return { allowed: false, reason: "resource_tenant_mismatch" };
    }
    return { allowed: true, reason: "tenant_boundary_ok" };
  }
}
