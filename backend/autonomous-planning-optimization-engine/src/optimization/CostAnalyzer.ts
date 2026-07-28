import type { PlannedStep, Recommendation, WorkflowDefinition } from "../types/workflow";
import { createRecommendation } from "../recommendations/recommendationFactory";

export class CostAnalyzer {
  estimate(steps: PlannedStep[]): number {
    return Number(steps.reduce((sum, step) => sum + step.expectedCost * step.retryPolicy.attempts, 0).toFixed(4));
  }

  recommend(workflow: WorkflowDefinition, steps: PlannedStep[]): Recommendation[] {
    const total = this.estimate(steps);
    const maxCost = workflow.constraints?.maxCost;
    if (!maxCost || total <= maxCost) return [];

    const costly = [...steps].sort((a, b) => b.expectedCost - a.expectedCost)[0];
    return [
      createRecommendation(workflow.id, "cost", "high", "Reduce high-cost execution path", `Step ${costly.id} dominates expected workflow cost.`, {
        costDelta: Number((maxCost - total).toFixed(4))
      }, { stepId: costly.id, predictedCost: total, maxCost })
    ];
  }
}
