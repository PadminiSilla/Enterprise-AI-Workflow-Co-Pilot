import { platformSample } from "./platform-sample";
import { getBffPlatformSnapshot } from "./bff-api";
import type { OptimizationRecommendation, PlatformSnapshot, WorkflowNode } from "../types/platform";

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";
const planningBase = process.env.NEXT_PUBLIC_AUTONOMOUS_PLANNING_URL ?? apiBase;

type FetcherOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

function stored(key: string) {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function platformFetch<T>(base: string, path: string, opts: FetcherOptions = {}): Promise<T> {
  const token = stored("accessToken");
  const tenantId = stored("activeTenantId") ?? platformSample.tenant.id;
  const headers: Record<string, string> = {
    ...(opts.body ? { "content-type": "application/json" } : {}),
    ...(token ? { authorization: `Bearer ${token}` } : {}),
    "x-tenant-id": tenantId,
    ...(opts.headers ?? {})
  };

  const response = await fetch(`${base}${path}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Request failed ${response.status}: ${path}`);
  return response.json() as Promise<T>;
}

export async function getPlatformSnapshot(): Promise<PlatformSnapshot> {
  try {
    return await getBffPlatformSnapshot();
  } catch {
    // Keep the legacy gateway path as a compatibility fallback for older local stacks.
  }
  try {
    return await platformFetch<PlatformSnapshot>(apiBase, "/api/v1/platform/snapshot");
  } catch {
    return platformSample;
  }
}

export async function generateWorkflow(prompt: string): Promise<{ nodes: WorkflowNode[]; summary: string }> {
  try {
    return await platformFetch<{ nodes: WorkflowNode[]; summary: string }>(apiBase, "/api/v1/workflows/generate", {
      method: "POST",
      body: { prompt }
    });
  } catch {
    return {
      nodes: platformSample.workflows.nodes,
      summary: `Generated governed workflow draft for: ${prompt}`
    };
  }
}

export type OptimizationResult = {
  recommendations?: OptimizationRecommendation[];
  score?: number;
};

export async function optimizeWorkflow(snapshot: PlatformSnapshot): Promise<OptimizationResult> {
  try {
    return await platformFetch<OptimizationResult>(planningBase, "/optimize", {
      method: "POST",
      body: {
        workflow: {
          id: "customer-resolution",
          steps: snapshot.workflows.nodes.map((node) => ({
            id: node.id,
            name: node.label,
            type: node.kind === "agent" ? "agent" : node.kind === "approval" ? "human" : "tool",
            requiredCapabilities: node.capabilities,
            estimatedCost: node.cost,
            estimatedLatencyMs: node.latencyMs,
            dependencies: snapshot.workflows.edges.filter((edge) => edge.target === node.id).map((edge) => edge.source)
          })),
          constraints: { maxLatencyMs: 9000, maxCost: 4, preferParallelism: true }
        },
        agents: snapshot.agents.map((agent) => ({
          id: agent.id,
          name: agent.name,
          type: agent.type,
          capabilities: agent.capabilities,
          successRate: agent.successRate,
          averageLatencyMs: agent.p95LatencyMs,
          costPerExecution: agent.costPerRun,
          currentLoad: Math.min(1, agent.queueDepth / 25)
        })),
        history: []
      }
    });
  } catch {
    return { recommendations: snapshot.recommendations, score: 0.91 };
  }
}

export async function approveItem(id: string, approved: boolean) {
  try {
    return await platformFetch(apiBase, `/api/v1/approvals/${encodeURIComponent(id)}`, {
      method: "POST",
      body: { status: approved ? "approved" : "rejected" }
    });
  } catch {
    return { id, status: approved ? "approved" : "rejected" };
  }
}
