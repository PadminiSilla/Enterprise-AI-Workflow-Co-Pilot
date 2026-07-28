import { AgentInvoker } from "../agents/AgentInvoker";
import type { WorkflowExecution, WorkflowStep } from "../types/workflow";
import { evaluateCondition } from "../utils/conditions";
import { RuntimeError } from "../utils/errors";
import { sleep } from "../utils/sleep";

export interface StepExecutionResult {
  output: unknown;
  nextStepIds?: string[];
  wait?: boolean;
}

export class StepExecutor {
  constructor(private readonly agentInvoker: AgentInvoker) {}

  async execute(step: WorkflowStep, execution: WorkflowExecution): Promise<StepExecutionResult> {
    switch (step.type) {
      case "trigger":
      case "webhook":
        return { output: { accepted: true, input: execution.context.input } };
      case "agent":
      case "ai-task":
        return { output: await this.agentInvoker.invoke(step, execution) };
      case "condition":
        return this.executeCondition(step, execution);
      case "parallel":
        return { output: { fanout: step.next }, nextStepIds: step.next };
      case "loop":
        return this.executeLoop(step, execution);
      case "delay":
        await sleep(Number(step.config.delayMs ?? 1000));
        return { output: { delayedMs: Number(step.config.delayMs ?? 1000) } };
      case "approval":
      case "human-review":
        return { output: { waitingFor: step.type }, wait: true };
      default:
        throw new RuntimeError(`Unsupported step type '${step.type}'.`, "UNSUPPORTED_STEP_TYPE", 422, { stepId: step.id });
    }
  }

  private executeCondition(step: WorkflowStep, execution: WorkflowExecution): StepExecutionResult {
    const context = {
      input: execution.context.input,
      variables: execution.context.variables,
      steps: Object.fromEntries(Object.entries(execution.steps).map(([id, state]) => [id, state.output]))
    };

    for (const [expression, target] of Object.entries(step.branches ?? {})) {
      if (evaluateCondition(expression, context)) {
        return { output: { selected: expression, target }, nextStepIds: [target] };
      }
    }

    return { output: { selected: "default", targets: step.next }, nextStepIds: step.next };
  }

  private executeLoop(step: WorkflowStep, execution: WorkflowExecution): StepExecutionResult {
    const items = Array.isArray(step.config.items) ? step.config.items : [];
    const maxIterations = Number(step.config.maxIterations ?? items.length ?? 0);
    const iterations = Math.max(0, Math.min(maxIterations, items.length));
    return {
      output: {
        iterations,
        items: items.slice(0, iterations),
        strategy: "runtime-local"
      },
      nextStepIds: step.next
    };
  }
}
