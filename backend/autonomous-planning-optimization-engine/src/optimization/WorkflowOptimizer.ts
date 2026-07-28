import { randomUUID } from "node:crypto";
import type { AgentCandidate, ExecutionMetric, PlannedStep, Recommendation, WorkflowDefinition, WorkflowPlan } from "../types/workflow";
import { AgentSelectionEngine } from "./AgentSelectionEngine";
import { CostAnalyzer } from "./CostAnalyzer";
import { FailurePredictor } from "./FailurePredictor";
import { LatencyAnalyzer } from "./LatencyAnalyzer";
import { ExecutionScorer } from "../scoring/ExecutionScorer";
import { createRecommendation } from "../recommendations/recommendationFactory";

export class WorkflowOptimizer {
  constructor(
    private readonly agentSelection = new AgentSelectionEngine(),
    private readonly failurePredictor = new FailurePredictor(),
    private readonly costAnalyzer = new CostAnalyzer(),
    private readonly latencyAnalyzer = new LatencyAnalyzer(),
    private readonly scorer = new ExecutionScorer()
  ) {}

  optimize(workflow: WorkflowDefinition, agents: AgentCandidate[], history: ExecutionMetric[]): WorkflowPlan {
    const planned = workflow.steps.map((step) => {
      const agent = step.type === "agent" ? this.agentSelection.select(step, agents) : undefined;
      const riskScore = this.failurePredictor.score(step, history);
      const retryPolicy = this.tuneRetryPolicy(riskScore, step.retryPolicy);
      return {
        ...step,
        selectedAgentId: agent?.id,
        executionGroup: 0,
        priority: 0,
        riskScore,
        expectedCost: step.estimatedCost ?? agent?.costPerExecution ?? 0.01,
        expectedLatencyMs: step.estimatedLatencyMs ?? agent?.averageLatencyMs ?? 1000,
        retryPolicy
      } satisfies PlannedStep;
    });

    const grouped = this.assignExecutionGroups(planned, Boolean(workflow.constraints?.preferParallelism));
    const parallelGroups = this.toParallelGroups(grouped);
    const predictedCost = this.costAnalyzer.estimate(grouped);
    const predictedLatencyMs = this.latencyAnalyzer.estimateCriticalPathMs(grouped);
    const failureProbability = this.failurePredictor.workflowFailureProbability(grouped);
    const recommendations = this.recommend(workflow, grouped, agents);
    const score = this.scorer.score({ predictedCost, predictedLatencyMs, failureProbability, recommendationCount: recommendations.length }, workflow.constraints);

    return {
      workflowId: workflow.id,
      planId: randomUUID(),
      executionPath: grouped.sort((a, b) => a.executionGroup - b.executionGroup || b.priority - a.priority),
      parallelGroups,
      predictedCost,
      predictedLatencyMs,
      failureProbability,
      score,
      recommendations,
      generatedAt: new Date().toISOString(),
      policy: "heuristic"
    };
  }

  private assignExecutionGroups(steps: PlannedStep[], preferParallelism: boolean): PlannedStep[] {
    const byId = new Map(steps.map((step) => [step.id, step]));
    const memo = new Map<string, number>();
    const groupFor = (step: PlannedStep): number => {
      const cached = memo.get(step.id);
      if (cached !== undefined) return cached;
      const deps = step.dependencies ?? [];
      const group = deps.length === 0 ? 0 : Math.max(...deps.map((id) => (byId.get(id) ? groupFor(byId.get(id)!) + 1 : 0)));
      memo.set(step.id, group);
      return group;
    };

    return steps.map((step) => ({
      ...step,
      executionGroup: preferParallelism ? groupFor(step) : steps.findIndex((candidate) => candidate.id === step.id),
      priority: Math.round((1 - step.riskScore) * 1000 - step.expectedLatencyMs / 100)
    }));
  }

  private toParallelGroups(steps: PlannedStep[]): string[][] {
    const groups = new Map<number, string[]>();
    for (const step of steps) {
      groups.set(step.executionGroup, [...(groups.get(step.executionGroup) ?? []), step.id]);
    }
    return [...groups.entries()].sort(([a], [b]) => a - b).map(([, ids]) => ids);
  }

  private tuneRetryPolicy(riskScore: number, current?: PlannedStep["retryPolicy"]): PlannedStep["retryPolicy"] {
    const base = current ?? { attempts: 3, backoffMs: 500, strategy: "exponential" as const };
    if (riskScore > 0.55) return { attempts: Math.min(6, base.attempts + 2), backoffMs: Math.max(base.backoffMs, 1000), strategy: "jitter" };
    if (riskScore < 0.12) return { ...base, attempts: Math.max(1, base.attempts - 1) };
    return base;
  }

  private recommend(workflow: WorkflowDefinition, steps: PlannedStep[], agents: AgentCandidate[]): Recommendation[] {
    const missingAgentSteps = steps.filter((step) => step.type === "agent" && !step.selectedAgentId);
    const parallelCandidates = this.toParallelGroups(steps).filter((group) => group.length > 1);
    return [
      ...this.costAnalyzer.recommend(workflow, steps),
      ...this.latencyAnalyzer.recommend(workflow, steps),
      ...missingAgentSteps.map((step) =>
        createRecommendation(workflow.id, "agent-selection", "critical", "Register compatible agent", `No compatible agent was available for ${step.id}.`, {}, {
          stepId: step.id,
          requiredCapabilities: step.requiredCapabilities,
          availableAgentTypes: [...new Set(agents.map((agent) => agent.type))]
        })
      ),
      ...(parallelCandidates.length
        ? [
            createRecommendation(workflow.id, "parallelization", "low", "Execute independent branches together", "The dependency graph contains independent steps that can run concurrently.", {
              latencyDeltaMs: -Math.round(Math.max(...steps.map((step) => step.expectedLatencyMs)) * 0.5)
            }, { parallelGroups: parallelCandidates })
          ]
        : []),
      createRecommendation(workflow.id, "rl-policy", "low", "Emit reinforcement learning reward signal", "Plan outcomes can train future orchestration policies through the RL hook.", {}, {
        rewardFeatures: ["cost", "latency", "failureProbability", "retryCount"]
      })
    ];
  }
}
