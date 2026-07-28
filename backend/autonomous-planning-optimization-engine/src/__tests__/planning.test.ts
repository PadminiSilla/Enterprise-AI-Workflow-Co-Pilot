import { describe, expect, it } from "vitest";
import { WorkflowOptimizer } from "../optimization/WorkflowOptimizer";
import { SimulationEngine } from "../simulation/SimulationEngine";
import { SelfHealingCoordinator } from "../repair/SelfHealingCoordinator";
import type { AgentCandidate, WorkflowDefinition } from "../types/workflow";

const workflow = {
  id: "wf-test",
  steps: [
    {
      id: "extract",
      name: "Extract",
      type: "agent",
      agentType: "extractor",
      requiredCapabilities: ["ocr"],
      dependencies: [],
      estimatedLatencyMs: 1000,
      estimatedCost: 0.1
    },
    {
      id: "classify",
      name: "Classify",
      type: "agent",
      agentType: "classifier",
      requiredCapabilities: ["nlp"],
      dependencies: ["extract"],
      estimatedLatencyMs: 600,
      estimatedCost: 0.05
    },
    {
      id: "notify",
      name: "Notify",
      type: "tool",
      requiredCapabilities: [],
      dependencies: ["extract"],
      estimatedLatencyMs: 200,
      estimatedCost: 0.01
    }
  ],
  constraints: { maxCost: 2, maxLatencyMs: 5000, preferParallelism: true }
} satisfies WorkflowDefinition;

const agents: AgentCandidate[] = [
  {
    id: "extractor-fast",
    name: "Extractor Fast",
    type: "extractor",
    capabilities: ["ocr"],
    successRate: 0.98,
    averageLatencyMs: 800,
    costPerExecution: 0.08,
    currentLoad: 0.2
  },
  {
    id: "classifier-stable",
    name: "Classifier Stable",
    type: "classifier",
    capabilities: ["nlp"],
    successRate: 0.96,
    averageLatencyMs: 500,
    costPerExecution: 0.04,
    currentLoad: 0.1
  }
];

describe("WorkflowOptimizer", () => {
  it("creates scored plans with selected agents and parallel groups", () => {
    const plan = new WorkflowOptimizer().optimize(workflow, agents, []);

    expect(plan.workflowId).toBe("wf-test");
    expect(plan.executionPath.find((step) => step.id === "extract")?.selectedAgentId).toBe("extractor-fast");
    expect(plan.executionPath.find((step) => step.id === "classify")?.selectedAgentId).toBe("classifier-stable");
    expect(plan.parallelGroups.some((group) => group.includes("classify") && group.includes("notify"))).toBe(true);
    expect(plan.score).toBeGreaterThan(0);
  });
});

describe("SimulationEngine", () => {
  it("simulates latency and reliability from a plan", () => {
    const plan = new WorkflowOptimizer().optimize(workflow, agents, []);
    const simulation = new SimulationEngine().simulate(plan, 50);

    expect(simulation.iterations).toBe(50);
    expect(simulation.p95LatencyMs).toBeGreaterThanOrEqual(simulation.p50LatencyMs);
    expect(simulation.successProbability).toBeGreaterThan(0);
  });
});

describe("SelfHealingCoordinator", () => {
  it("recommends replacement and retry tuning for failed steps", () => {
    const repair = new SelfHealingCoordinator().repair({
      workflow,
      agents: [...agents, { ...agents[0], id: "extractor-backup", currentLoad: 0.05 }],
      history: [],
      mode: "sync",
      failure: { stepId: "extract", failedAgentId: "extractor-fast", errorCode: "TIMEOUT" }
    });

    expect(repair.actions.map((action) => action.type)).toContain("replace-agent");
    expect(repair.actions.map((action) => action.type)).toContain("increase-retry");
    expect(repair.actions.map((action) => action.type)).toContain("split-step");
  });
});
