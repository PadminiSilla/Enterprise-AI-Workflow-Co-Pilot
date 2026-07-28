import type { AgentRuntime, RiskLevel, WorkflowTemplate } from "../../types/platform";

export type MarketplaceAssetKind = "workflow" | "agent" | "blueprint" | "strategy";
export type MarketplaceVisibility = "public" | "enterprise" | "private" | "team";

export type TemplateVersion = {
  id: string;
  version: string;
  createdAt: string;
  author: string;
  changelog: string;
  runtimeCompatibility: string;
  governance: RiskLevel;
};

export type TemplateDependency = {
  id: string;
  name: string;
  type: "agent" | "memory" | "event" | "approval" | "connector" | "runtime";
  required: boolean;
};

export type MarketplaceTemplate = WorkflowTemplate & {
  kind: MarketplaceAssetKind;
  visibility: MarketplaceVisibility;
  owner: string;
  version: string;
  tags: string[];
  publishedAt: string;
  teamShared: boolean;
  permissions: string[];
  dependencies: TemplateDependency[];
  versions: TemplateVersion[];
  analytics: {
    executions: number;
    successRate: number;
    avgLatencyMs: number;
    monthlySavingsUsd: number;
  };
  reviews: Array<{ id: string; author: string; rating: number; comment: string; createdAt: string }>;
};

export type AgentPackage = AgentRuntime & {
  packageId: string;
  publisher: string;
  version: string;
  installs: number;
  rating: number;
  visibility: MarketplaceVisibility;
  governance: RiskLevel;
  description: string;
  dependencies: TemplateDependency[];
};

export type MarketplaceCollection = {
  id: string;
  title: string;
  description: string;
  assetIds: string[];
  audience: string;
};

export type PublishingDraft = {
  name: string;
  description: string;
  category: string;
  visibility: MarketplaceVisibility;
  tags: string[];
  governance: RiskLevel;
};

export type MarketplaceSnapshot = {
  templates: MarketplaceTemplate[];
  agents: AgentPackage[];
  collections: MarketplaceCollection[];
  recommendations: MarketplaceTemplate[];
  myAssets: MarketplaceTemplate[];
};
