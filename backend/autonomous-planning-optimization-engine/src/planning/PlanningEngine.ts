import { context, trace } from "@opentelemetry/api";
import type { AgentCandidate, ExecutionMetric, WorkflowDefinition, WorkflowPlan } from "../types/workflow";
import { WorkflowOptimizer } from "../optimization/WorkflowOptimizer";
import type { GraphRepository } from "../repositories/GraphRepository";

export class PlanningEngine {
  private readonly tracer = trace.getTracer("autonomous-planning-optimization-engine");

  constructor(
    private readonly optimizer = new WorkflowOptimizer(),
    private readonly graphRepository?: GraphRepository
  ) {}

  async plan(workflow: WorkflowDefinition, agents: AgentCandidate[], history: ExecutionMetric[]): Promise<WorkflowPlan> {
    return this.tracer.startActiveSpan("planning.plan", async (span) => {
      try {
        const graphHints = await this.graphRepository?.analyzeWorkflowGraph(workflow).catch(() => undefined);
        const enriched = graphHints?.parallelizablePairs?.length
          ? { ...workflow, constraints: { ...workflow.constraints, preferParallelism: true } }
          : workflow;
        const plan = this.optimizer.optimize(enriched, agents, history);
        span.setAttributes({
          "workflow.id": workflow.id,
          "plan.score": plan.score,
          "plan.failure_probability": plan.failureProbability
        });
        return plan;
      } finally {
        span.end();
        context.active();
      }
    });
  }
}
