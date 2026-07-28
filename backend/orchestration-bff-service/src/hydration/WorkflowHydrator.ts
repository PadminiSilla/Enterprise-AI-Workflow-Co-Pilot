import type { CrossServiceCache } from "../cache/CrossServiceCache";
import type { DownstreamClients } from "../aggregation/DownstreamClients";
import type { TenantContext, WorkflowContextDto } from "../types";

export class WorkflowHydrator {
  constructor(private readonly clients: DownstreamClients, private readonly cache: CrossServiceCache) {}

  async hydrate(workflowId: string, context: TenantContext): Promise<WorkflowContextDto> {
    return this.cache.getOrSet(`workflow:${context.tenantId}:${workflowId}`, async () => {
      const [runtime, memory, authorization, recommendations, collaboration] = await Promise.all([
        this.tryGet<Record<string, unknown>>(this.clients.runtime, `/workflows/${encodeURIComponent(workflowId)}`, context, fallbackRuntime(workflowId)),
        this.tryGet<Record<string, unknown>>(this.clients.memory, `/memory/workflows/${encodeURIComponent(workflowId)}`, context, { memories: [] }),
        this.tryGet<Record<string, unknown>>(this.clients.authorization, `/permissions/workflows/${encodeURIComponent(workflowId)}`, context, { permissions: ["workflow:read", "workflow:execute"] }),
        this.tryGet<unknown[]>(this.clients.planning, `/recommendations/workflows/${encodeURIComponent(workflowId)}`, context, []),
        this.tryGet<Record<string, unknown>>(this.clients.collaboration, `/sessions/workflows/${encodeURIComponent(workflowId)}`, context, { participants: [] })
      ]);

      return {
        workflowId,
        tenantId: context.tenantId,
        graph: normalizeGraph(runtime),
        runtime,
        memory,
        authorization,
        recommendations,
        collaboration,
        hydratedAt: new Date().toISOString()
      };
    }, 20);
  }

  private async tryGet<T>(client: { get: (path: string, context: TenantContext) => Promise<T> }, path: string, context: TenantContext, fallback: T): Promise<T> {
    try {
      return await client.get(path, context);
    } catch {
      return fallback;
    }
  }
}

function fallbackRuntime(workflowId: string) {
  return {
    id: workflowId,
    name: "Customer resolution orchestration",
    nodes: [
      { id: "trigger", label: "Customer Event", type: "trigger", status: "running", owner: "event-bus", latencyMs: 120, risk: "low" },
      { id: "classify", label: "Intent Classifier", type: "agent", status: "running", owner: "agent-registry", latencyMs: 920, risk: "low" },
      { id: "memory", label: "Policy Memory", type: "memory", status: "running", owner: "knowledge-graph", latencyMs: 480, risk: "medium" },
      { id: "approval", label: "High-Risk Approval", type: "approval", status: "waiting", owner: "authorization", latencyMs: 3000, risk: "high" }
    ],
    edges: [
      { id: "e1", source: "trigger", target: "classify" },
      { id: "e2", source: "classify", target: "memory" },
      { id: "e3", source: "memory", target: "approval" }
    ]
  };
}

function normalizeGraph(runtime: Record<string, unknown>): WorkflowContextDto["graph"] {
  const nodes = Array.isArray(runtime.nodes) ? runtime.nodes : [];
  const edges = Array.isArray(runtime.edges) ? runtime.edges : [];
  return {
    nodes: nodes.map((node) => node as WorkflowContextDto["graph"]["nodes"][number]),
    edges: edges.map((edge) => edge as WorkflowContextDto["graph"]["edges"][number])
  };
}
