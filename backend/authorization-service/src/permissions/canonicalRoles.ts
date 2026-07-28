import { actions, resources } from "../types";

export const canonicalPlatformRoles = ["Owner", "Admin", "Manager", "Developer", "Operator", "Viewer"] as const;

export type CanonicalPlatformRole = (typeof canonicalPlatformRoles)[number];

const roleActions: Record<CanonicalPlatformRole, string[]> = {
  Owner: [...actions],
  Admin: ["read", "write", "execute", "approve", "replay", "manage"],
  Manager: ["read", "write", "execute", "approve", "replay"],
  Developer: ["read", "write", "execute"],
  Operator: ["read", "execute", "replay"],
  Viewer: ["read"]
};

export function canonicalRolePermissionSeed(tenantId: string) {
  return canonicalPlatformRoles.map((role) => ({
    tenantId,
    role,
    permissions: resources.flatMap((resource) =>
      roleActions[role].map((action) => ({
        resource,
        action,
        permission: `${resource}:${action}`
      }))
    )
  }));
}
