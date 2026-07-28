import type { WorkflowConstraints } from "../types/workflow";

export class ExecutionScorer {
  score(
    input: { predictedCost: number; predictedLatencyMs: number; failureProbability: number; recommendationCount: number },
    constraints?: WorkflowConstraints
  ): number {
    const costScore = constraints?.maxCost ? Math.max(0, 1 - input.predictedCost / constraints.maxCost) : 0.8;
    const latencyScore = constraints?.maxLatencyMs ? Math.max(0, 1 - input.predictedLatencyMs / constraints.maxLatencyMs) : 0.8;
    const reliabilityScore = Math.max(0, 1 - input.failureProbability);
    const recommendationPenalty = Math.min(0.15, input.recommendationCount * 0.02);
    return Number(Math.max(0, Math.min(1, costScore * 0.25 + latencyScore * 0.25 + reliabilityScore * 0.45 - recommendationPenalty)).toFixed(4));
  }
}
