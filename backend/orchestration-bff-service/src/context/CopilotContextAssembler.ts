import type { TraceAssembler } from "../aggregation/TraceAssembler";
import type { WorkflowHydrator } from "../hydration/WorkflowHydrator";
import type { DownstreamClients } from "../aggregation/DownstreamClients";
import type { CopilotContextDto, TenantContext } from "../types";

export class CopilotContextAssembler {
  constructor(
    private readonly clients: DownstreamClients,
    private readonly workflowHydrator: WorkflowHydrator,
    private readonly traceAssembler: TraceAssembler
  ) {}

  async assemble(context: TenantContext, options: { workflowId?: string; executionId?: string; sessionId?: string }): Promise<CopilotContextDto> {
    const workflow = options.workflowId ? await this.workflowHydrator.hydrate(options.workflowId, context) : await this.workflowHydrator.hydrate("customer-resolution", context);
    const execution = options.executionId ? await this.traceAssembler.fullTrace(options.executionId, context) : undefined;
    const [memories, recommendations, agents, collaboration, permissions] = await Promise.all([
      this.tryGet<unknown[]>(this.clients.memory, `/memory/search?q=${encodeURIComponent(workflow.workflowId)}`, context, []),
      this.tryGet<unknown[]>(this.clients.planning, `/recommendations/workflows/${encodeURIComponent(workflow.workflowId)}`, context, workflow.recommendations),
      this.tryGet<unknown[]>(this.clients.agents, "/agents", context, []),
      this.tryGet<Record<string, unknown>>(this.clients.collaboration, `/sessions/${encodeURIComponent(options.sessionId ?? workflow.workflowId)}`, context, workflow.collaboration),
      this.tryGet<unknown[]>(this.clients.authorization, "/permissions/me", context, ["workflow:read", "workflow:execute", "marketplace:install"])
    ]);

    return {
      tenant: { id: context.tenantId, rbacProfile: context.roles[0] ?? "Platform Administrator" },
      workflow,
      execution,
      memories,
      recommendations,
      agents,
      collaboration,
      permissions: Array.isArray(permissions) ? permissions.map(String) : ["workflow:read"],
      assembledAt: new Date().toISOString()
    };
  }

  private async tryGet<T>(client: { get: (path: string, context: TenantContext) => Promise<T> }, path: string, context: TenantContext, fallback: T): Promise<T> {
    try {
      return await client.get(path, context);
    } catch {
      return fallback;
    }
  }
}
