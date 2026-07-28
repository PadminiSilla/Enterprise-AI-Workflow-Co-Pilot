import { randomUUID } from "node:crypto";
import type { AgentCandidate, RepairPlan, WorkflowDefinition } from "../types/workflow";
import type { RepairRequest } from "../schemas/planningSchemas";

export class SelfHealingCoordinator {
  repair(request: RepairRequest): RepairPlan {
    const failedStep = request.workflow.steps.find((step) => step.id === request.failure.stepId);
    const alternatives = failedStep ? this.compatibleAgents(failedStep.agentType, failedStep.requiredCapabilities ?? [], request.agents, request.failure.failedAgentId) : [];
    const actions: RepairPlan["actions"] = [];

    if (failedStep && alternatives[0]) {
      actions.push({
        type: "replace-agent",
        stepId: failedStep.id,
        reason: "A lower-load compatible agent is available for the failed step.",
        patch: { selectedAgentId: alternatives[0].id }
      });
    }

    if (failedStep) {
      actions.push({
        type: "increase-retry",
        stepId: failedStep.id,
        reason: "Observed failure should be isolated with jittered retry backoff.",
        patch: { retryPolicy: { attempts: 5, backoffMs: 1500, strategy: "jitter" } }
      });
    }

    if (request.failure.errorCode === "TIMEOUT" && failedStep) {
      actions.push({
        type: "split-step",
        stepId: failedStep.id,
        reason: "Timeout failure indicates work should be decomposed or checkpointed.",
        patch: { checkpointing: true, maxSegmentLatencyMs: Math.round((failedStep.estimatedLatencyMs ?? 1000) / 2) }
      });
    }

    return {
      workflowId: request.workflow.id,
      repairId: randomUUID(),
      actions,
      confidence: Number(Math.min(0.95, 0.45 + actions.length * 0.16).toFixed(4)),
      generatedAt: new Date().toISOString()
    };
  }

  private compatibleAgents(agentType: string | undefined, capabilities: string[], agents: AgentCandidate[], exclude?: string): AgentCandidate[] {
    return agents
      .filter((agent) => agent.id !== exclude)
      .filter((agent) => !agentType || agent.type === agentType)
      .filter((agent) => capabilities.every((capability) => agent.capabilities.includes(capability)))
      .sort((a, b) => b.successRate - a.successRate || a.currentLoad - b.currentLoad);
  }
}

export class AutonomousWorkflowRepair {
  constructor(private readonly coordinator = new SelfHealingCoordinator()) {}

  repair(request: RepairRequest): RepairPlan {
    return this.coordinator.repair(request);
  }
}
