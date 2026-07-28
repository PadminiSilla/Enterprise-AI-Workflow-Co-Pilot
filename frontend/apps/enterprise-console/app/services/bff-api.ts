import { platformSample } from "./platform-sample";
import type {
  AgentRuntime,
  ApprovalItem,
  GovernanceSignal,
  MemoryRecord,
  OptimizationRecommendation,
  PlatformSnapshot,
  ReasoningTrace,
  RiskLevel,
  WorkflowNode,
  WorkflowTemplate
} from "../types/platform";

const bffBase = process.env.NEXT_PUBLIC_ORCHESTRATION_BFF_URL ?? process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

type WorkspaceOverviewDto = {
  tenant: { id: string; name: string; rbacProfile: string };
  metrics: { activeRuns: number; successRate: number; p95LatencyMs: number; costToday: number };
  workflows: Array<{
    workflowId: string;
    graph: { nodes: Array<Record<string, unknown>>; edges: Array<Record<string, unknown>> };
    recommendations?: unknown[];
    memory?: Record<string, unknown>;
  }>;
  agents: unknown[];
  approvals: unknown[];
  marketplace: unknown[];
  serviceHealth: Record<string, string>;
  generatedAt: string;
};

type MarketplaceFeaturedDto = {
  templates: unknown[];
  agents: unknown[];
  collections: unknown[];
  recommendations: unknown[];
  generatedAt: string;
};

type RequestOptions = {
  method?: string;
  body?: unknown;
};

function stored(key: string) {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function tenantId() {
  return stored("activeTenantId") ?? platformSample.tenant.id;
}

export function getBffWebSocketUrl() {
  const configured = process.env.NEXT_PUBLIC_ORCHESTRATION_BFF_WS_URL ?? process.env.NEXT_PUBLIC_PLATFORM_WS_URL;
  if (configured) return configured;
  if (typeof window === "undefined") return undefined;
  if (!bffBase) return `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/realtime/ws`;
  const url = new URL(bffBase, window.location.origin);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = "/realtime/ws";
  return url.toString();
}

export async function bffRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!bffBase) throw new Error("orchestration-bff-service URL is not configured");
  const token = stored("accessToken");
  const response = await fetch(`${bffBase}${path}`, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers: {
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      "x-tenant-id": tenantId(),
      "x-user-id": stored("activeUserId") ?? "console-user",
      "x-user-roles": stored("activeUserRoles") ?? platformSample.tenant.rbacProfile
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`BFF ${response.status}: ${path}`);
  return response.json() as Promise<T>;
}

function risk(value: unknown, fallback: RiskLevel = "medium"): RiskLevel {
  return value === "low" || value === "medium" || value === "high" || value === "critical" ? value : fallback;
}

function normalizeNode(node: Record<string, unknown>, index: number): WorkflowNode {
  const kind = String(node.kind ?? node.type ?? "agent");
  return {
    id: String(node.id ?? `node-${index + 1}`),
    label: String(node.label ?? `Workflow step ${index + 1}`),
    kind: kind === "trigger" || kind === "tool" || kind === "decision" || kind === "approval" || kind === "memory" || kind === "event" ? kind : "agent",
    owner: String(node.owner ?? "orchestration-bff-service"),
    status: node.status === "queued" || node.status === "succeeded" || node.status === "failed" || node.status === "waiting" ? node.status : "running",
    latencyMs: Number(node.latencyMs ?? 600 + index * 180),
    cost: Number(node.cost ?? 0.05),
    risk: risk(node.risk, index > 2 ? "medium" : "low"),
    capabilities: Array.isArray(node.capabilities) ? node.capabilities.map(String) : ["orchestration"]
  };
}

function normalizeAgent(agent: unknown, index: number): AgentRuntime {
  const source = typeof agent === "object" && agent ? agent as Record<string, unknown> : {};
  return {
    ...platformSample.agents[index % platformSample.agents.length],
    id: String(source.id ?? `agent-${index + 1}`),
    name: String(source.name ?? `Runtime Agent ${index + 1}`),
    type: String(source.type ?? "agent"),
    status: source.status === "offline" ? "offline" : source.status === "degraded" ? "degraded" : "online",
    queueDepth: Number(source.queueDepth ?? index + 2)
  };
}

function normalizeTemplate(template: unknown, index: number): WorkflowTemplate {
  const source = typeof template === "object" && template ? template as Record<string, unknown> : {};
  return {
    ...platformSample.marketplace[index % platformSample.marketplace.length],
    id: String(source.id ?? `tpl-${index + 1}`),
    name: String(source.name ?? `Marketplace Asset ${index + 1}`),
    category: String(source.category ?? "Enterprise"),
    description: String(source.description ?? "Governed workflow asset from orchestration-bff-service."),
    governance: risk(source.governance, "medium")
  };
}

function normalizeApproval(item: unknown, index: number): ApprovalItem {
  const source = typeof item === "object" && item ? item as Record<string, unknown> : {};
  return {
    ...platformSample.approvals[index % platformSample.approvals.length],
    id: String(source.id ?? `approval-${index + 1}`),
    title: String(source.title ?? source.name ?? `Pending approval ${index + 1}`),
    status: source.status === "approved" || source.status === "rejected" ? source.status : "pending"
  };
}

function memoryFromOverview(overview: WorkspaceOverviewDto): MemoryRecord[] {
  const workflowMemories = overview.workflows.flatMap((workflow) => {
    const memories = workflow.memory?.memories;
    return Array.isArray(memories) ? memories : [];
  });
  return workflowMemories.length
    ? workflowMemories.slice(0, 6).map((item, index) => {
        const source = typeof item === "object" && item ? item as Record<string, unknown> : {};
        return {
          ...platformSample.memories[index % platformSample.memories.length],
          id: String(source.id ?? `memory-${index + 1}`),
          title: String(source.title ?? "BFF memory context"),
          summary: String(source.summary ?? "Memory attached by orchestration-bff-service.")
        };
      })
    : platformSample.memories;
}

export function platformSnapshotFromWorkspaceOverview(overview: WorkspaceOverviewDto): PlatformSnapshot {
  const workflow = overview.workflows[0];
  const nodes = workflow?.graph.nodes?.length ? workflow.graph.nodes.map(normalizeNode) : platformSample.workflows.nodes;
  const edges = workflow?.graph.edges?.length
    ? workflow.graph.edges.map((edge, index) => ({
        id: String(edge.id ?? `edge-${index + 1}`),
        source: String(edge.source ?? nodes[index]?.id ?? "start"),
        target: String(edge.target ?? nodes[index + 1]?.id ?? "end"),
        label: edge.label ? String(edge.label) : undefined
      }))
    : platformSample.workflows.edges;

  const recommendations = (workflow?.recommendations?.length ? workflow.recommendations : platformSample.recommendations) as OptimizationRecommendation[];

  return {
    tenant: { id: overview.tenant.id, name: overview.tenant.name, plan: platformSample.tenant.plan, region: platformSample.tenant.region, rbacProfile: overview.tenant.rbacProfile },
    workflows: { nodes, edges, ...overview.metrics },
    agents: overview.agents.length ? overview.agents.map(normalizeAgent) : platformSample.agents,
    memories: memoryFromOverview(overview),
    marketplace: overview.marketplace.length ? overview.marketplace.map(normalizeTemplate) : platformSample.marketplace,
    recommendations: recommendations.length ? recommendations : platformSample.recommendations,
    approvals: overview.approvals.length ? overview.approvals.map(normalizeApproval) : platformSample.approvals,
    governance: Object.entries(overview.serviceHealth).map<GovernanceSignal>(([id, status], index) => ({
      id,
      title: `${id} service health`,
      domain: index % 2 === 0 ? "workflow" : "audit",
      severity: status === "healthy" ? "low" : status === "degraded" ? "medium" : "high",
      owner: "Platform Operations",
      openFindings: status === "healthy" ? 0 : 1,
      trend: status === "healthy" ? -1 : 1
    })),
    traces: nodes.slice(0, 4).map<ReasoningTrace>((node, index) => ({
      id: `trace-${node.id}`,
      step: node.id,
      observation: `${node.label} reported ${node.status} via BFF workspace context.`,
      decision: index === 0 ? "Continue orchestration." : "Attach runtime evidence to workspace overview.",
      confidence: 0.86 + index * 0.02,
      timestamp: overview.generatedAt
    }))
  };
}

export async function getBffPlatformSnapshot() {
  const overview = await bffRequest<WorkspaceOverviewDto>("/workspace/overview");
  return platformSnapshotFromWorkspaceOverview(overview);
}

export async function getBffMarketplaceFeatured() {
  return bffRequest<MarketplaceFeaturedDto>("/marketplace/featured");
}
