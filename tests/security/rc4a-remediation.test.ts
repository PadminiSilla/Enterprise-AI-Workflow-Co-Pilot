import { describe, expect, it } from "vitest";
import { hasPermission, hasRole, normalizeRoles, PLATFORM_ROLES } from "../../backend/shared/src/auth/rbac";
import { TenantWorkspaceResolver } from "../../backend/orchestration-bff-service/src/context/TenantWorkspaceResolver";
import { MarketplaceSecurityPolicy } from "../../backend/orchestration-bff-service/src/marketplace/MarketplaceSecurityPolicy";
import { eventQuerySchema, publishEventSchema, subscribeSchema } from "../../backend/universal-event-bus-service/src/schemas/eventSchemas";
import { RuntimeGovernance } from "../../backend/workflow-runtime-engine/src/governance/RuntimeGovernance";
import type { ExecuteRequest } from "../../backend/workflow-runtime-engine/src/schemas/runtimeSchemas";

const workflow = {
  workflowId: "wf-rc4a",
  name: "RC4A",
  version: "1.0.0",
  metadata: { estimatedCost: 5 },
  steps: [
    {
      id: "agent",
      name: "Agent",
      type: "agent" as const,
      dependencies: [],
      next: [],
      config: { capabilities: ["agent:invoke"] },
      metadata: {},
      retryPolicy: { maxAttempts: 1, backoffMs: 0, strategy: "fixed" as const, retryableErrors: ["Error"] },
      timeout: { timeoutMs: 1000 },
      rollback: { enabled: true, strategy: "checkpoint" as const }
    }
  ],
  execution: { entrypoints: ["agent"], ordering: ["agent"] }
};

function executeRequest(patch: Partial<ExecuteRequest> = {}): ExecuteRequest {
  return {
    workflow,
    input: {},
    tenantId: "tenant-a",
    mode: "inline",
    governance: { costCeiling: 10, executionQuota: 1, allowedAgentCapabilities: ["agent:invoke"] },
    ...patch
  };
}

describe("RC-4A remediation controls", () => {
  it("canonicalizes RBAC roles and permissions", () => {
    expect(PLATFORM_ROLES).toEqual(["Owner", "Admin", "Manager", "Developer", "Operator", "Viewer"]);
    expect(normalizeRoles(["platform-admin", "sre", "auditor"])).toEqual(["Admin", "Operator", "Viewer"]);
    expect(hasRole({ roles: ["Admin"] }, "Viewer")).toBe(true);
    expect(hasPermission({ roles: ["Manager"] }, "workflow:approve")).toBe(true);
    expect(hasPermission({ roles: ["Viewer"] }, "workflow:execute")).toBe(false);
  });

  it("rejects missing BFF tenant and user context", () => {
    const resolver = new TenantWorkspaceResolver();
    expect(() => resolver.fromRequest({ headers: { "x-user-id": "user-1" }, id: "req-1" } as never)).toThrow("x-tenant-id");
    expect(() => resolver.fromRequest({ headers: { "x-tenant-id": "tenant-a" }, id: "req-1" } as never)).toThrow("x-user-id");
    expect(resolver.fromRequest({ headers: { "x-tenant-id": "tenant-a", "x-user-id": "user-1" }, id: "req-1" } as never).tenantId).toBe("tenant-a");
  });

  it("requires tenant context in event bus publish, subscribe, and query schemas", () => {
    expect(() => publishEventSchema.parse({ type: "workflow.started", source: "test" })).toThrow();
    expect(() => subscribeSchema.parse({})).toThrow();
    expect(() => eventQuerySchema.parse({ limit: 10 })).toThrow();
  });

  it("filters marketplace assets by ownership, signature, dependency allowlist, and version trust", () => {
    const policy = new MarketplaceSecurityPolicy();
    const context = { tenantId: "tenant-a", userId: "user-1", roles: ["Manager"], correlationId: "corr-1" };

    expect(
      policy.filter(
        [{ id: "trusted", ownerTenantId: "tenant-a", signatureVerified: true, versionTrust: "trusted", dependencies: ["@enterprise-copilot/workflow-core"] }],
        context
      )
    ).toHaveLength(1);

    expect(
      policy.filter(
        [
          { id: "wrong-owner", ownerTenantId: "tenant-b", signatureVerified: true, versionTrust: "trusted", dependencies: ["@enterprise-copilot/workflow-core"] },
          { id: "unsigned", ownerTenantId: "tenant-a", signatureVerified: false, versionTrust: "trusted", dependencies: ["@enterprise-copilot/workflow-core"] },
          { id: "bad-version", ownerTenantId: "tenant-a", signatureVerified: true, versionTrust: "untrusted", dependencies: ["@enterprise-copilot/workflow-core"] },
          { id: "bad-dep", ownerTenantId: "tenant-a", signatureVerified: true, versionTrust: "trusted", dependencies: ["left-pad"] }
        ],
        context
      )
    ).toHaveLength(0);
  });

  it("enforces runtime tenant, cost, quota, and agent capability restrictions", () => {
    const governance = new RuntimeGovernance();
    expect(() => governance.authorizeStart(executeRequest({ tenantId: "" }))).toThrow("tenantId");
    expect(() => governance.authorizeStart(executeRequest({ workflow: { ...workflow, metadata: { estimatedCost: 50 } } }))).toThrow("cost");

    governance.recordStart("tenant-a");
    expect(() => governance.authorizeStart(executeRequest())).toThrow("quota");

    expect(() =>
      new RuntimeGovernance().authorizeStart(
        executeRequest({
          governance: { costCeiling: 10, executionQuota: 1, allowedAgentCapabilities: [] },
          workflow: { ...workflow, steps: [{ ...workflow.steps[0], config: { capabilities: ["secrets:read"] } }] }
        })
      )
    ).toThrow("capabilities");
  });
});
