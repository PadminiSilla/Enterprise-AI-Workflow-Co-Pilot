export const PLATFORM_ROLES = ["Owner", "Admin", "Manager", "Developer", "Operator", "Viewer"] as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export interface ExecutionContext {
  tenantId?: string;
  userId?: string;
  roles?: string[];
}

const roleRank: Record<PlatformRole, number> = {
  Owner: 6,
  Admin: 5,
  Manager: 4,
  Developer: 3,
  Operator: 2,
  Viewer: 1
};

const aliases: Record<string, PlatformRole> = {
  owner: "Owner",
  admin: "Admin",
  "platform-admin": "Admin",
  manager: "Manager",
  "workflow-owner": "Manager",
  developer: "Developer",
  user: "Developer",
  operator: "Operator",
  sre: "Operator",
  service: "Operator",
  viewer: "Viewer",
  auditor: "Viewer",
  analyst: "Viewer",
  integration: "Operator"
};

export const ROLE_PERMISSIONS: Record<PlatformRole, string[]> = {
  Owner: ["tenant:administer", "rbac:manage", "workspace:manage", "runtime:administer", "marketplace:publish", "secrets:manage"],
  Admin: ["rbac:manage", "workspace:manage", "runtime:administer", "marketplace:publish", "secrets:read"],
  Manager: ["workspace:manage", "workflow:approve", "workflow:execute", "marketplace:import", "runtime:replay"],
  Developer: ["workflow:write", "workflow:execute", "marketplace:import", "agent:invoke"],
  Operator: ["runtime:operate", "workflow:resume", "workflow:cancel", "agent:invoke"],
  Viewer: ["workspace:read", "workflow:read", "marketplace:read", "runtime:read"]
};

export function normalizeRole(role: string): PlatformRole | undefined {
  return aliases[role] ?? aliases[role.toLowerCase()];
}

export function normalizeRoles(roles: string[] = []): PlatformRole[] {
  return Array.from(new Set(roles.map(normalizeRole).filter((role): role is PlatformRole => !!role)));
}

export function requireRole(ctx: ExecutionContext, required: string) {
  const normalizedRequired = normalizeRole(required);
  if (!normalizedRequired || !hasRole(ctx, normalizedRequired)) {
    throw new Error(`RBAC: missing role ${required}`);
  }
}

export function hasRole(ctx: ExecutionContext, role: string) {
  const required = normalizeRole(role);
  if (!required) return false;
  return normalizeRoles(ctx.roles).some((candidate) => roleRank[candidate] >= roleRank[required]);
}

export function hasPermission(ctx: ExecutionContext, permission: string) {
  return normalizeRoles(ctx.roles).some((role) => ROLE_PERMISSIONS[role].includes(permission) || ROLE_PERMISSIONS[role].includes("*"));
}
