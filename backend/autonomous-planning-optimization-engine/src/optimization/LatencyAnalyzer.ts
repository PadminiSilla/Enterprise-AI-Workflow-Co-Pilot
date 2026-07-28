import type { PlannedStep, Recommendation, WorkflowDefinition } from "../types/workflow";
import { createRecommendation } from "../recommendations/recommendationFactory";

export class LatencyAnalyzer {
  estimateCriticalPathMs(steps: PlannedStep[]): number {
    const byId = new Map(steps.map((step) => [step.id, step]));
    const memo = new Map<string, number>();

    const visit = (step: PlannedStep): number => {
      const cached = memo.get(step.id);
      if (cached !== undefined) return cached;
      const dependencyLatency = Math.max(0, ...(step.dependencies ?? []).map((id) => (byId.get(id) ? visit(byId.get(id)!) : 0)));
      const total = dependencyLatency + step.expectedLatencyMs;
      memo.set(step.id, total);
      return total;
    };

    return Math.max(...steps.map(visit));
  }

  bottlenecks(steps: PlannedStep[]): Array<{ stepId: string; contribution: number; reason: string }> {
    const total = Math.max(1, steps.reduce((sum, step) => sum + step.expectedLatencyMs, 0));
    return steps
      .map((step) => ({
        stepId: step.id,
        contribution: Number((step.expectedLatencyMs / total).toFixed(4)),
        reason: step.riskScore > 0.45 ? "High latency and elevated failure risk" : "High latency contribution"
      }))
      .filter((item) => item.contribution >= 0.2)
      .sort((a, b) => b.contribution - a.contribution);
  }

  recommend(workflow: WorkflowDefinition, steps: PlannedStep[]): Recommendation[] {
    const criticalPath = this.estimateCriticalPathMs(steps);
    const bottleneck = this.bottlenecks(steps)[0];
    if (!bottleneck && (!workflow.constraints?.maxLatencyMs || criticalPath <= workflow.constraints.maxLatencyMs)) return [];

    return [
      createRecommendation(workflow.id, "bottleneck", "medium", "Shorten critical execution path", "A latency-heavy step is a strong candidate for caching, decomposition, or faster agent routing.", {
        latencyDeltaMs: -Math.round((bottleneck?.contribution ?? 0.15) * criticalPath)
      }, { bottleneck, criticalPath, maxLatencyMs: workflow.constraints?.maxLatencyMs })
    ];
  }
}
