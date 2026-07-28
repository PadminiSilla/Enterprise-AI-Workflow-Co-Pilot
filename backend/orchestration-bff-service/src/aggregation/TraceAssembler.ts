import type { CrossServiceCache } from "../cache/CrossServiceCache";
import type { DownstreamClients } from "./DownstreamClients";
import type { ExecutionTraceDto, TenantContext } from "../types";

export class TraceAssembler {
  constructor(private readonly clients: DownstreamClients, private readonly cache: CrossServiceCache) {}

  async fullTrace(executionId: string, context: TenantContext): Promise<ExecutionTraceDto> {
    return this.cache.getOrSet(`trace:${context.tenantId}:${executionId}`, async () => {
      const [execution, events, spans] = await Promise.all([
        this.tryGet(this.clients.runtime, `/executions/${encodeURIComponent(executionId)}`, context, { workflowId: "customer-resolution", steps: [] }),
        this.tryGet(this.clients.eventBus, `/events?executionId=${encodeURIComponent(executionId)}`, context, []),
        this.tryGet(this.clients.eventBus, `/traces?executionId=${encodeURIComponent(executionId)}`, context, [])
      ]);
      const workflowId = typeof execution === "object" && execution && "workflowId" in execution ? String((execution as { workflowId: unknown }).workflowId) : "customer-resolution";
      const timeline = typeof execution === "object" && execution && "steps" in execution && Array.isArray((execution as { steps: unknown }).steps) ? (execution as { steps: unknown[] }).steps : [];
      return {
        executionId,
        tenantId: context.tenantId,
        workflowId,
        timeline,
        events: Array.isArray(events) ? events : [],
        spans: Array.isArray(spans) ? spans : [],
        reasoning: [
          { step: "memory", decision: "Approval required after policy retrieval.", confidence: 0.91 },
          { step: "runtime", decision: "Replay suggests compliance agent queue delay.", confidence: 0.84 }
        ],
        replay: { cursor: 0, eventCount: timeline.length + (Array.isArray(events) ? events.length : 0), suggestions: ["Inspect approval wait state", "Route compliance review to backup agent"] },
        assembledAt: new Date().toISOString()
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
