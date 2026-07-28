import { describe, expect, it } from "vitest";
import { calculateKpis } from "../kpi";

describe("KPI calculations", () => {
  it("calculates rates as percentages", () => {
    const result = calculateKpis({
      workflowRuns: 10,
      completedWorkflows: 8,
      agentRuns: 20,
      approvalQueue: 1,
      groundedAnswers: 9,
      totalAnswers: 10
    });

    expect(result.workflowCompletionRate).toBe(80);
    expect(result.groundedAnswerRate).toBe(90);
  });
});
