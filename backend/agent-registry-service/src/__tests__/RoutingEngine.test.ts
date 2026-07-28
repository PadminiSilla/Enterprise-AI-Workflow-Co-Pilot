import { describe, expect, it } from "vitest";
import { AgentLoadBalancer } from "../routing/AgentLoadBalancer";
import { CapabilityResolver } from "../routing/CapabilityResolver";
import type { AgentMetadata } from "../types/agent";

const baseAgent: AgentMetadata = {
  agentId: "research-1",
  name: "Research Agent",
  kind: "research-agent",
  version: "1.0.0",
  capabilities: ["research.search"],
  status: "active",
  health: { state: "healthy", heartbeatTtlMs: 60000, lastHeartbeatAt: new Date().toISOString(), details: {} },
  tenantId: "tenant-a",
  costProfile: { unit: "request", estimatedCost: 0.02, currency: "USD" },
  performanceMetrics: { successRate: 0.99, averageLatencyMs: 1000, p95LatencyMs: 1500, currentLoad: 1, maxConcurrency: 10, weight: 1 },
  metadata: {},
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

describe("agent routing", () => {
  it("matches primary and fallback capabilities", () => {
    const matches = new CapabilityResolver().match([baseAgent], "research.deep", ["research.search"]);
    expect(matches).toHaveLength(1);
  });

  it("prefers lower cost under cost-aware routing", () => {
    const expensive = { ...baseAgent, agentId: "expensive", costProfile: { ...baseAgent.costProfile, estimatedCost: 1 } };
    const cheap = { ...baseAgent, agentId: "cheap", costProfile: { ...baseAgent.costProfile, estimatedCost: 0.01 } };

    const selected = new AgentLoadBalancer().choose([expensive, cheap], {
      capability: "research.search",
      tenantId: "tenant-a",
      strategy: "lowest-cost",
      fallbackCapabilities: [],
      excludeAgentIds: []
    });

    expect(selected?.agentId).toBe("cheap");
  });
});
