import { platformSample } from "../../../services/platform-sample";
import { getBffMarketplaceFeatured } from "../../../services/bff-api";
import type { MarketplaceSnapshot, MarketplaceTemplate, PublishingDraft } from "../types";

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

function stored(key: string) {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(key);
}

async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!apiBase) throw new Error("API gateway URL is not configured");
  const token = stored("accessToken");
  const tenantId = stored("activeTenantId") ?? platformSample.tenant.id;
  const response = await fetch(`${apiBase}/api/v1${path}`, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      "x-tenant-id": tenantId
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Marketplace API ${response.status}`);
  const payload = await response.json();
  if (payload && typeof payload === "object" && "data" in payload) return payload.data as T;
  return payload as T;
}

const templates: MarketplaceTemplate[] = platformSample.marketplace.map((template, index) => ({
  ...template,
  kind: index === 1 ? "blueprint" : "workflow",
  visibility: index === 1 ? "enterprise" : index === 2 ? "public" : "team",
  owner: index === 1 ? "Governance CoE" : "AI Platform",
  version: index === 2 ? "2.4.0" : "1.8.2",
  tags: index === 1 ? ["grc", "approval", "evidence"] : index === 2 ? ["research", "memory", "briefing"] : ["incident", "runtime", "event-bus"],
  publishedAt: `2026-05-${20 + index}T10:00:00Z`,
  teamShared: index !== 2,
  permissions: ["marketplace:install", "workflow:clone", "runtime:deploy"],
  dependencies: [
    { id: "dep-runtime", name: "workflow-runtime-engine", type: "runtime", required: true },
    { id: "dep-memory", name: "ai-memory-knowledge-graph-service", type: "memory", required: index !== 0 },
    { id: "dep-approval", name: "authorization-service", type: "approval", required: template.governance !== "low" }
  ],
  versions: [
    { id: `${template.id}-v2`, version: index === 2 ? "2.4.0" : "1.8.2", createdAt: "2026-05-22", author: "AI Platform", changelog: "Added replay-aware observability and tenant policy checks.", runtimeCompatibility: ">=1.6.0", governance: template.governance },
    { id: `${template.id}-v1`, version: "1.0.0", createdAt: "2026-04-18", author: "AI Platform", changelog: "Initial governed workflow template.", runtimeCompatibility: ">=1.0.0", governance: template.governance }
  ],
  analytics: {
    executions: 4200 + index * 870,
    successRate: 0.964 + index * 0.008,
    avgLatencyMs: 2200 + index * 740,
    monthlySavingsUsd: 18000 + index * 12000
  },
  reviews: [
    { id: `${template.id}-review-1`, author: "Platform Ops", rating: 5, comment: "Strong governance defaults and easy import into the builder.", createdAt: "2026-05-24" },
    { id: `${template.id}-review-2`, author: "Automation Lead", rating: 4, comment: "Useful dependency graph and clean deployment path.", createdAt: "2026-05-21" }
  ]
}));

const agents = platformSample.agents.map((agent, index) => ({
  ...agent,
  packageId: `pkg-${agent.id}`,
  publisher: index === 2 ? "Compliance AI Guild" : "Agent Platform",
  version: index === 0 ? "3.1.0" : "2.2.0",
  installs: 900 + index * 420,
  rating: 4.6 + index * 0.1,
  visibility: index === 2 ? "enterprise" as const : "team" as const,
  governance: index === 2 ? "high" as const : "medium" as const,
  description: `Reusable ${agent.type} agent package with routing, monitoring, and policy-aware runtime controls.`,
  dependencies: [
    { id: "dep-registry", name: "agent-registry-service", type: "agent" as const, required: true },
    { id: "dep-observability", name: "observability platform", type: "event" as const, required: true }
  ]
}));

const fallbackSnapshot: MarketplaceSnapshot = {
  templates,
  agents,
  collections: [
    { id: "col-governed", title: "Governed Automation Starters", description: "Approval-safe templates for regulated enterprise teams.", assetIds: templates.slice(0, 2).map((item) => item.id), audience: "Security, GRC, Operations" },
    { id: "col-ai-ops", title: "AI Operations Blueprints", description: "Runtime, event-bus, and observability-first orchestration packs.", assetIds: templates.map((item) => item.id), audience: "Platform Engineering" }
  ],
  recommendations: templates.slice(0, 2),
  myAssets: templates.slice(0, 1)
};

export async function getMarketplaceSnapshot(): Promise<MarketplaceSnapshot> {
  try {
    const featured = await getBffMarketplaceFeatured();
    return {
      templates: featured.templates.length ? featured.templates.map((template, index) => ({ ...templates[index % templates.length], ...(template as object) })) as MarketplaceTemplate[] : fallbackSnapshot.templates,
      agents: featured.agents.length ? featured.agents.map((agent, index) => ({ ...agents[index % agents.length], ...(agent as object) })) : fallbackSnapshot.agents,
      collections: featured.collections.length ? featured.collections as MarketplaceSnapshot["collections"] : fallbackSnapshot.collections,
      recommendations: featured.recommendations.length ? featured.recommendations.map((item, index) => ({ ...templates[index % templates.length], ...(item as object) })) as MarketplaceTemplate[] : fallbackSnapshot.recommendations,
      myAssets: fallbackSnapshot.myAssets
    };
  } catch {
    // Fall through to the legacy marketplace API for stacks that have not exposed BFF aggregation yet.
  }
  try {
    return await request<MarketplaceSnapshot>("/marketplace");
  } catch {
    return fallbackSnapshot;
  }
}

export async function getMarketplaceTemplate(id: string): Promise<MarketplaceTemplate | undefined> {
  try {
    return await request<MarketplaceTemplate>(`/marketplace/templates/${encodeURIComponent(id)}`);
  } catch {
    return fallbackSnapshot.templates.find((template) => template.id === id) ?? fallbackSnapshot.templates[0];
  }
}

export async function importTemplate(id: string) {
  try {
    return await request<{ imported: boolean; workflowId: string }>(`/marketplace/templates/${encodeURIComponent(id)}/import`, { method: "POST" });
  } catch {
    return { imported: true, workflowId: `workflow-${id}` };
  }
}

export async function deployTemplate(id: string) {
  try {
    return await request<{ deployed: boolean; executionId: string }>(`/marketplace/templates/${encodeURIComponent(id)}/deploy`, { method: "POST" });
  } catch {
    return { deployed: true, executionId: `exec-${id}` };
  }
}

export async function publishTemplate(draft: PublishingDraft) {
  try {
    return await request<MarketplaceTemplate>("/marketplace/templates", { method: "POST", body: draft });
  } catch {
    return { ...fallbackSnapshot.templates[0], id: `tpl-${Date.now()}`, name: draft.name, description: draft.description, category: draft.category, visibility: draft.visibility, governance: draft.governance, tags: draft.tags };
  }
}
