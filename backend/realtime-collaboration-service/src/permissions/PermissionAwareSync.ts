import { config } from "../config";
import type { CollaborationRoom, CollaborationUser } from "../types";

export class PermissionAwareSync {
  async assertCan(room: CollaborationRoom, user: CollaborationUser, action: "read" | "write" | "approve" | "debug") {
    if (user.tenantId !== room.tenantId) return { allowed: false, reason: "tenant_mismatch" };
    if (user.roles?.includes("admin") || user.roles?.includes("collaboration-admin")) return { allowed: true, reason: "role_admin" };

    try {
      const response = await fetch(`${config.AUTHORIZATION_SERVICE_URL}/authorize`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-internal-service": "realtime-collaboration-service" },
        body: JSON.stringify({
          tenantId: room.tenantId,
          subject: { id: user.id, type: "user", tenantId: user.tenantId, roles: user.roles ?? [] },
          resource: { type: mapResource(room.resourceType), id: room.resourceId, tenantId: room.tenantId },
          action: mapAction(action)
        })
      });
      if (response.ok) return { allowed: true, reason: "authorization_service_allow" };
    } catch {
      // Local fallback keeps collaboration available in dev and isolated deployments.
    }

    const allowed = action === "read" || user.roles?.some((role) => ["editor", "approver", "debugger"].includes(role));
    return { allowed: !!allowed, reason: allowed ? "local_role_allow" : "permission_denied" };
  }
}

function mapResource(resourceType: string) {
  if (resourceType === "workflow" || resourceType === "react-flow") return "workflows";
  if (resourceType === "execution-debug") return "executions";
  if (resourceType === "agent-operation") return "agents";
  if (resourceType === "excalidraw") return "diagrams";
  return resourceType;
}

function mapAction(action: string) {
  if (action === "debug") return "execute";
  return action;
}
