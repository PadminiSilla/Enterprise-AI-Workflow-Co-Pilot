import type { AgentCandidate, WorkflowStep } from "../types/workflow";

export class AgentSelectionEngine {
  select(step: WorkflowStep, agents: AgentCandidate[]): AgentCandidate | undefined {
    const compatible = agents.filter((agent) => {
      if (step.agentType && agent.type !== step.agentType) return false;
      return (step.requiredCapabilities ?? []).every((capability) => agent.capabilities.includes(capability));
    });

    return compatible
      .map((agent) => ({
        agent,
        score:
          agent.successRate * 0.45 +
          (1 - agent.currentLoad) * 0.2 +
          (1 / Math.max(1, agent.averageLatencyMs / 1000)) * 0.2 +
          (1 / Math.max(1, agent.costPerExecution + 1)) * 0.15
      }))
      .sort((a, b) => b.score - a.score)[0]?.agent;
  }
}
