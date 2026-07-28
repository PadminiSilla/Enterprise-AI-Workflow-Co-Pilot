import type { ExecutionMetric, PlannedStep, WorkflowStep } from "../types/workflow";

export class FailurePredictor {
  score(step: WorkflowStep, history: ExecutionMetric[]): number {
    const scoped = history.filter((metric) => metric.stepId === step.id || metric.agentId === step.agentType);
    const failures = scoped.filter((metric) => ["failed", "timeout"].includes(metric.status)).length;
    const retries = scoped.filter((metric) => metric.status === "retried").length;
    const observed = scoped.length ? (failures + retries * 0.35) / scoped.length : 0.08;
    const complexity = Math.min(0.25, ((step.dependencies?.length ?? 0) * 0.04) + ((step.requiredCapabilities?.length ?? 0) * 0.03));
    const humanPenalty = step.type === "human" ? 0.12 : 0;
    return Number(Math.min(0.95, observed * 0.7 + complexity + humanPenalty).toFixed(4));
  }

  workflowFailureProbability(steps: PlannedStep[]): number {
    const success = steps.reduce((probability, step) => probability * (1 - step.riskScore), 1);
    return Number((1 - success).toFixed(4));
  }
}
