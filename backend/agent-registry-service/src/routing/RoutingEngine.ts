import { trace } from "@opentelemetry/api";
import type { AgentRepository } from "../repositories/AgentRepository";
import { CapabilityResolver } from "./CapabilityResolver";
import { AgentLoadBalancer } from "./AgentLoadBalancer";
import type { AgentMetadata, ResolveAgentRequest, ResolveAgentResult } from "../types/agent";
import { RegistryError } from "../utils/errors";
import type { AgentEventBus } from "../events/AgentEventBus";

export class RoutingEngine {
  private readonly tracer = trace.getTracer("agent-registry-service");

  constructor(
    private readonly repository: AgentRepository,
    private readonly eventBus: AgentEventBus,
    private readonly capabilityResolver = new CapabilityResolver(),
    private readonly loadBalancer = new AgentLoadBalancer()
  ) {}

  async resolve(request: ResolveAgentRequest): Promise<ResolveAgentResult> {
    return this.tracer.startActiveSpan("agent.resolve", async (span) => {
      try {
        const allAgents = await this.repository.list({ tenantId: request.tenantId });
        const globalAgents = request.tenantId === "global" ? [] : await this.repository.list({ tenantId: "global" });
        const candidates = this.filterCandidates([...allAgents, ...globalAgents], request);
        const agent = this.loadBalancer.choose(candidates, request);

        if (!agent) {
          throw new RegistryError(`No healthy agent found for capability '${request.capability}'.`, "AGENT_RESOLUTION_FAILED", 404, {
            capability: request.capability,
            tenantId: request.tenantId
          });
        }

        const failoverCandidates = candidates.filter((candidate) => candidate.agentId !== agent.agentId);
        await this.eventBus.publish({
          type: "agent.resolved",
          agentId: agent.agentId,
          tenantId: request.tenantId,
          payload: { capability: request.capability, strategy: request.strategy, candidates: candidates.map((candidate) => candidate.agentId) }
        });

        return {
          agent,
          candidates,
          strategy: request.strategy,
          failover: {
            available: failoverCandidates.length > 0,
            agentIds: failoverCandidates.map((candidate) => candidate.agentId)
          }
        };
      } catch (error) {
        span.recordException(error as Error);
        throw error;
      } finally {
        span.end();
      }
    });
  }

  private filterCandidates(agents: AgentMetadata[], request: ResolveAgentRequest): AgentMetadata[] {
    const unique = new Map(agents.map((agent) => [`${agent.tenantId}:${agent.agentId}`, agent]));
    return this.capabilityResolver
      .match([...unique.values()], request.capability, request.fallbackCapabilities)
      .filter((agent) => !request.excludeAgentIds.includes(agent.agentId))
      .filter((agent) => agent.status === "active" || agent.status === "registered")
      .filter((agent) => agent.health.state === "healthy" || agent.health.state === "degraded")
      .filter((agent) => !request.requiredVersion || agent.version === request.requiredVersion)
      .filter((agent) => !request.preferredVersion || agent.version === request.preferredVersion || !request.requiredVersion)
      .filter((agent) => !request.region || agent.region === request.region);
  }
}
