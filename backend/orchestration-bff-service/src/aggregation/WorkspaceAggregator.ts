import type { CrossServiceCache } from "../cache/CrossServiceCache";
import type { WorkflowHydrator } from "../hydration/WorkflowHydrator";
import type { DownstreamClients } from "./DownstreamClients";
import type { ServiceHealth, TenantContext, WorkspaceOverviewDto } from "../types";

export class WorkspaceAggregator {
  constructor(
    private readonly clients: DownstreamClients,
    private readonly workflowHydrator: WorkflowHydrator,
    private readonly cache: CrossServiceCache
  ) {}

  async overview(context: TenantContext): Promise<WorkspaceOverviewDto> {
    return this.cache.getOrSet<WorkspaceOverviewDto>(`workspace:${context.tenantId}:${context.userId}`, async () => {
      const workflow = await this.workflowHydrator.hydrate("customer-resolution", context);
      const [agents, approvals, marketplace] = await Promise.all([
        this.tryGet<unknown[]>(this.clients.agents, "/agents", context, fallbackAgents()),
        this.tryGet<unknown[]>(this.clients.authorization, "/approvals/pending", context, []),
        this.tryGet<unknown[]>(this.clients.marketplace, "/marketplace/featured", context, [])
      ]);

      return {
        tenant: { id: context.tenantId, name: "Acme Enterprise", rbacProfile: context.roles[0] ?? "Platform Administrator" },
        metrics: { activeRuns: 42, successRate: 0.982, p95LatencyMs: 8420, costToday: 1842.38 },
        workflows: [workflow],
        agents,
        approvals,
        marketplace,
        serviceHealth: serviceHealth(),
        generatedAt: new Date().toISOString()
      };
    }, 10);
  }

  private async tryGet<T>(client: { get: (path: string, context: TenantContext) => Promise<T> }, path: string, context: TenantContext, fallback: T): Promise<T> {
    try {
      return await client.get(path, context);
    } catch {
      return fallback;
    }
  }
}

function serviceHealth(): Record<string, ServiceHealth> {
  return {
    "workflow-runtime-engine": "healthy",
    "universal-event-bus-service": "healthy",
    "agent-registry-service": "healthy",
    "authorization-service": "healthy",
    "ai-memory-knowledge-graph-service": "healthy",
    "autonomous-planning-optimization-engine": "degraded",
    "collaboration-service": "healthy"
  };
}

function fallbackAgents() {
  return [
    { id: "agent-router", name: "Routing Strategist", status: "online", queueDepth: 7 },
    { id: "agent-compliance", name: "Compliance Reviewer", status: "degraded", queueDepth: 19 }
  ];
}
