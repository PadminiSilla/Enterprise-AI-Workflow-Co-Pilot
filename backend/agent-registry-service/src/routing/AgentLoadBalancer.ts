import type { AgentMetadata, ResolveAgentRequest } from "../types/agent";

export class AgentLoadBalancer {
  choose(candidates: AgentMetadata[], request: ResolveAgentRequest): AgentMetadata | undefined {
    const scored = candidates.map((agent) => ({ agent, score: this.score(agent, request) }));
    scored.sort((a, b) => b.score - a.score || a.agent.costProfile.estimatedCost - b.agent.costProfile.estimatedCost);
    return scored[0]?.agent;
  }

  private score(agent: AgentMetadata, request: ResolveAgentRequest): number {
    const loadRatio = agent.performanceMetrics.currentLoad / Math.max(agent.performanceMetrics.maxConcurrency, 1);
    const availability = Math.max(0, 1 - loadRatio);
    const success = agent.performanceMetrics.successRate;
    const latency = 1 / Math.max(agent.performanceMetrics.p95LatencyMs, 1);
    const cost = 1 / Math.max(agent.costProfile.estimatedCost || 0.000001, 0.000001);
    const weight = agent.performanceMetrics.weight;

    if (request.strategy === "lowest-cost") return cost * 5 + availability + success;
    if (request.strategy === "lowest-latency") return latency * 5000 + availability + success;
    if (request.strategy === "highest-success-rate") return success * 5 + availability + latency * 1000;
    return weight * availability * 2 + success * 2 + latency * 1000 + cost * 0.1;
  }
}
