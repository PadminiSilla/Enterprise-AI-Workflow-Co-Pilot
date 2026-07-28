import { describe, expect, it } from "vitest";
import { hasPermission, hasRole, normalizeRoles, PLATFORM_ROLES } from "../auth/rbac";

describe("canonical RBAC", () => {
  it("normalizes platform roles and legacy aliases", () => {
    expect(PLATFORM_ROLES).toEqual(["Owner", "Admin", "Manager", "Developer", "Operator", "Viewer"]);
    expect(normalizeRoles(["platform-admin", "sre", "auditor"])).toEqual(["Admin", "Operator", "Viewer"]);
  });

  it("applies hierarchy and permissions", () => {
    expect(hasRole({ roles: ["Admin"] }, "Viewer")).toBe(true);
    expect(hasRole({ roles: ["Viewer"] }, "Admin")).toBe(false);
    expect(hasPermission({ roles: ["Manager"] }, "workflow:approve")).toBe(true);
    expect(hasPermission({ roles: ["Viewer"] }, "workflow:execute")).toBe(false);
  });
});
