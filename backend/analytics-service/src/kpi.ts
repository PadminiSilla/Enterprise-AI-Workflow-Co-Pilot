export type MetricInput = {
  workflowRuns: number;
  completedWorkflows: number;
  agentRuns: number;
  approvalQueue: number;
  groundedAnswers: number;
  totalAnswers: number;
};

export function calculateKpis(input: MetricInput) {
  const completionRate = input.workflowRuns === 0 ? 0 : input.completedWorkflows / input.workflowRuns;
  const groundedAnswerRate = input.totalAnswers === 0 ? 0 : input.groundedAnswers / input.totalAnswers;

  return {
    workflowCompletionRate: Number((completionRate * 100).toFixed(2)),
    groundedAnswerRate: Number((groundedAnswerRate * 100).toFixed(2)),
    agentUtilization: input.agentRuns,
    approvalBacklog: input.approvalQueue,
    operationalHealth:
      completionRate >= 0.8 && groundedAnswerRate >= 0.9 && input.approvalQueue < 10 ? "green" : "yellow"
  };
}
