import type { TenantContext } from "../types";

const allowedDependencies = new Set(["@enterprise-copilot/workflow-core", "@enterprise-copilot/agent-sdk", "@enterprise-copilot/connectors"]);
const trustedVersionStates = new Set(["trusted", "verified", "pinned"]);

export type MarketplaceAsset = Record<string, unknown>;

export type MarketplaceValidationResult = {
  allowed: boolean;
  reason: string;
  asset: MarketplaceAsset;
};

export class MarketplaceSecurityPolicy {
  validate(asset: MarketplaceAsset, context: TenantContext): MarketplaceValidationResult {
    const ownerTenantId = String(asset.ownerTenantId ?? context.tenantId);
    if (ownerTenantId !== context.tenantId) return this.deny(asset, "owner_tenant_mismatch");

    if (asset.signatureVerified !== true) return this.deny(asset, "missing_or_invalid_signature");

    const versionTrust = String(asset.versionTrust ?? "untrusted");
    if (!trustedVersionStates.has(versionTrust)) return this.deny(asset, "untrusted_version");

    const dependencies = Array.isArray(asset.dependencies) ? asset.dependencies.map(String) : [];
    const deniedDependency = dependencies.find((dependency) => !allowedDependencies.has(dependency));
    if (deniedDependency) return this.deny(asset, `dependency_not_allowed:${deniedDependency}`);

    return { allowed: true, reason: "marketplace_asset_trusted", asset };
  }

  filter(assets: unknown[] | undefined, context: TenantContext) {
    return (assets ?? [])
      .filter((asset): asset is MarketplaceAsset => !!asset && typeof asset === "object" && !Array.isArray(asset))
      .map((asset) => this.validate(asset, context))
      .filter((result) => result.allowed)
      .map((result) => result.asset);
  }

  private deny(asset: MarketplaceAsset, reason: string): MarketplaceValidationResult {
    return { allowed: false, reason, asset };
  }
}
