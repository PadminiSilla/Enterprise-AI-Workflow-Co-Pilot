import type { WorkflowPlan } from "../types/workflow";

export interface RewardSignal {
  workflowId: string;
  planId: string;
  reward: number;
  features: Record<string, number>;
  emittedAt: string;
}

export class ReinforcementLearningHook {
  buildRewardSignal(plan: WorkflowPlan): RewardSignal {
    const reward = plan.score - plan.failureProbability * 0.4 - Math.min(0.2, plan.predictedCost / 100);
    return {
      workflowId: plan.workflowId,
      planId: plan.planId,
      reward: Number(reward.toFixed(4)),
      features: {
        score: plan.score,
        predictedCost: plan.predictedCost,
        predictedLatencyMs: plan.predictedLatencyMs,
        failureProbability: plan.failureProbability,
        parallelGroupCount: plan.parallelGroups.length
      },
      emittedAt: new Date().toISOString()
    };
  }
}
