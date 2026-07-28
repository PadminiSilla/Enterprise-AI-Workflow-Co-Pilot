import { describe, expect, it } from "vitest";
import { GraphCompiler } from "../compiler/GraphCompiler";
import { WorkflowValidator } from "../validators/WorkflowValidator";

const validGraph = {
  workflowId: "wf_customer_triage",
  name: "Customer triage",
  nodes: [
    { id: "trigger", type: "trigger", label: "New ticket" },
    { id: "classify", type: "ai-task", label: "Classify ticket" },
    { id: "route", type: "condition", label: "Route" },
    { id: "approve", type: "approval", label: "Manager approval" },
    { id: "agent", type: "agent", label: "Support agent" }
  ],
  edges: [
    { source: "trigger", target: "classify" },
    { source: "classify", target: "route" },
    { source: "route", target: "approve", condition: "high_risk" },
    { source: "route", target: "agent", condition: "standard" }
  ]
};

describe("GraphCompiler", () => {
  it("compiles graph nodes into executable workflow steps in dependency order", () => {
    const workflow = new GraphCompiler().compile(validGraph);

    expect(workflow.workflowId).toBe("wf_customer_triage");
    expect(workflow.steps.map((step) => step.id)).toEqual(["trigger", "classify", "route", "agent", "approve"]);
    expect(workflow.steps.find((step) => step.id === "route")?.branches).toEqual({
      high_risk: "approve",
      standard: "agent"
    });
    expect(workflow.execution.engineTargets).toContain("temporal");
    expect(workflow.steps[1].retryPolicy.maxAttempts).toBe(3);
  });

  it("rejects cycles", () => {
    expect(() =>
      new GraphCompiler().compile({
        ...validGraph,
        edges: [...validGraph.edges, { source: "agent", target: "classify" }]
      })
    ).toThrow(/Cycle detection failed/);
  });

  it("returns validation issues without throwing from validator", () => {
    const result = new WorkflowValidator().validate({
      nodes: [
        { id: "a", type: "trigger" },
        { id: "b", type: "agent" }
      ],
      edges: [
        { source: "a", target: "b" },
        { source: "b", target: "a" }
      ]
    });

    expect(result.valid).toBe(false);
    expect(result.issues[0].code).toBe("CYCLE_DETECTED");
  });
});
