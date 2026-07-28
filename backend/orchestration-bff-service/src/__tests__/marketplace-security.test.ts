import { describe, expect, it } from "vitest";
import { MarketplaceSecurityPolicy } from "../marketplace/MarketplaceSecurityPolicy";

const context = {
  tenantId: "tenant-a",
  userId: "user-1",
  roles: ["Manager"],
  correlationId: "corr-1"
};

describe("MarketplaceSecurityPolicy", () => {
  it("allows signed tenant-owned trusted assets", () => {
    const policy = new MarketplaceSecurityPolicy();
    const assets = policy.filter(
      [
        {
          id: "tpl-1",
          ownerTenantId: "tenant-a",
          signatureVerified: true,
          versionTrust: "trusted",
          dependencies: ["@enterprise-copilot/workflow-core"]
        }
      ],
      context
    );

    expect(assets).toHaveLength(1);
  });

  it("rejects owner mismatch, invalid signatures, untrusted versions, and denied dependencies", () => {
    const policy = new MarketplaceSecurityPolicy();
    const assets = policy.filter(
      [
        { id: "owner-mismatch", ownerTenantId: "tenant-b", signatureVerified: true, versionTrust: "trusted", dependencies: ["@enterprise-copilot/workflow-core"] },
        { id: "unsigned", ownerTenantId: "tenant-a", signatureVerified: false, versionTrust: "trusted", dependencies: ["@enterprise-copilot/workflow-core"] },
        { id: "untrusted", ownerTenantId: "tenant-a", signatureVerified: true, versionTrust: "untrusted", dependencies: ["@enterprise-copilot/workflow-core"] },
        { id: "bad-dep", ownerTenantId: "tenant-a", signatureVerified: true, versionTrust: "trusted", dependencies: ["left-pad"] }
      ],
      context
    );

    expect(assets).toHaveLength(0);
  });
});
