import { randomUUID } from "node:crypto";
import type { PlannedStep, SimulationResult, WorkflowPlan } from "../types/workflow";
import { LatencyAnalyzer } from "../optimization/LatencyAnalyzer";

export class SimulationEngine {
  constructor(private readonly latencyAnalyzer = new LatencyAnalyzer()) {}

  simulate(plan: WorkflowPlan, iterations: number): SimulationResult {
    const runs = Array.from({ length: iterations }, (_, index) => this.run(plan.executionPath, index));
    const sortedLatency = runs.map((run) => run.latencyMs).sort((a, b) => a - b);
    const expectedCost = runs.reduce((sum, run) => sum + run.cost, 0) / runs.length;
    const successes = runs.filter((run) => run.succeeded).length;

    return {
      workflowId: plan.workflowId,
      simulationId: randomUUID(),
      iterations,
      p50LatencyMs: percentile(sortedLatency, 0.5),
      p95LatencyMs: percentile(sortedLatency, 0.95),
      expectedCost: Number(expectedCost.toFixed(4)),
      successProbability: Number((successes / runs.length).toFixed(4)),
      bottlenecks: this.latencyAnalyzer.bottlenecks(plan.executionPath),
      generatedAt: new Date().toISOString()
    };
  }

  private run(steps: PlannedStep[], seed: number): { latencyMs: number; cost: number; succeeded: boolean } {
    let succeeded = true;
    let cost = 0;
    const groupLatency = new Map<number, number>();

    for (const step of steps) {
      const jitter = 0.75 + deterministicNoise(`${step.id}-${seed}`) * 0.6;
      const attempts = Math.max(1, Math.ceil(step.retryPolicy.attempts * (step.riskScore + 0.2)));
      cost += step.expectedCost * attempts;
      groupLatency.set(step.executionGroup, Math.max(groupLatency.get(step.executionGroup) ?? 0, step.expectedLatencyMs * jitter * attempts));
      if (deterministicNoise(`${seed}-${step.id}-fail`) < step.riskScore) succeeded = false;
    }

    return {
      latencyMs: Math.round([...groupLatency.values()].reduce((sum, latency) => sum + latency, 0)),
      cost,
      succeeded
    };
  }
}

function percentile(values: number[], p: number): number {
  const index = Math.min(values.length - 1, Math.floor(values.length * p));
  return Math.round(values[index] ?? 0);
}

function deterministicNoise(input: string): number {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967295;
}
