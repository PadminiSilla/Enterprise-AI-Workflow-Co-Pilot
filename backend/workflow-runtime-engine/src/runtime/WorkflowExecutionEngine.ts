import { trace } from "@opentelemetry/api";
import { randomUUID } from "node:crypto";
import type { ExecuteRequest, ResumeRequest } from "../schemas/runtimeSchemas";
import type { WorkflowExecution, WorkflowStep } from "../types/workflow";
import { EventBus } from "../events/EventBus";
import { StepExecutor } from "../executors/StepExecutor";
import { RuntimeError } from "../utils/errors";
import { StateManager } from "../state/StateManager";
import { RetryManager } from "./RetryManager";

export class WorkflowExecutionEngine {
  private readonly tracer = trace.getTracer("workflow-runtime-engine");

  constructor(
    private readonly stateManager: StateManager,
    private readonly stepExecutor: StepExecutor,
    private readonly retryManager: RetryManager,
    private readonly eventBus: EventBus
  ) {}

  async start(request: ExecuteRequest): Promise<WorkflowExecution> {
    const execution = await this.stateManager.createExecution({
      workflow: request.workflow,
      input: request.input,
      tenantId: request.tenantId,
      ownerId: request.ownerId,
      correlationId: request.correlationId ?? randomUUID()
    });

    await this.eventBus.publish({
      tenantId: execution.context.tenantId,
      executionId: execution.executionId,
      workflowId: execution.workflowId,
      type: "workflow.started",
      payload: { workflowVersion: execution.workflowVersion, correlationId: execution.context.correlationId }
    });

    return this.run(execution);
  }

  async resume(executionId: string, request: ResumeRequest): Promise<WorkflowExecution> {
    const execution = await this.stateManager.getExecution(executionId);
    if (!["waiting", "failed", "running"].includes(execution.status)) {
      throw new RuntimeError(`Execution '${executionId}' cannot be resumed from status '${execution.status}'.`, "EXECUTION_NOT_RESUMABLE", 409);
    }

    if (request.stepId && execution.steps[request.stepId]?.status === "waiting") {
      await this.stateManager.transitionStep(execution, request.stepId, request.signal === "rejected" ? "failed" : "completed", {
        output: request.payload,
        completedAt: new Date().toISOString()
      });
    }

    execution.context.variables = { ...execution.context.variables, ...request.payload };
    execution.currentSteps = this.readySteps(execution);
    await this.stateManager.transitionExecution(execution, "running");
    await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId, workflowId: execution.workflowId, type: "workflow.resumed", payload: request });

    return this.run(execution);
  }

  async cancel(executionId: string): Promise<WorkflowExecution> {
    const execution = await this.stateManager.getExecution(executionId);
    await this.stateManager.transitionExecution(execution, "cancelled");
    await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId, workflowId: execution.workflowId, type: "workflow.cancelled" });
    return execution;
  }

  async run(execution: WorkflowExecution): Promise<WorkflowExecution> {
    return this.tracer.startActiveSpan("workflow.run", async (span) => {
      try {
        await this.stateManager.transitionExecution(execution, "running");

        while (execution.status === "running") {
          const ready = this.readySteps(execution);
          if (ready.length === 0) break;

          execution.currentSteps = ready;
          await this.stateManager.save(execution);
          await Promise.all(ready.map((stepId) => this.executeStep(execution, this.stepById(execution, stepId))));

          if (Object.values(execution.steps).some((step) => step.status === "waiting")) {
            await this.stateManager.transitionExecution(execution, "waiting");
            return execution;
          }

          if (Object.values(execution.steps).some((step) => step.status === "failed")) {
            await this.rollback(execution);
            await this.stateManager.transitionExecution(execution, "failed");
            await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "workflow.failed", payload: { failedStepId: execution.failedStepId } });
            return execution;
          }
        }

        if (this.isComplete(execution)) {
          await this.stateManager.transitionExecution(execution, "completed");
          await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "workflow.completed" });
        }

        return execution;
      } catch (error) {
        span.recordException(error as Error);
        await this.stateManager.transitionExecution(execution, "failed");
        await this.eventBus.publish({
          executionId: execution.executionId,
          tenantId: execution.context.tenantId,
          workflowId: execution.workflowId,
          type: "workflow.failed",
          payload: { error: error instanceof Error ? error.message : String(error) }
        });
        return execution;
      } finally {
        span.end();
      }
    });
  }

  private async executeStep(execution: WorkflowExecution, step: WorkflowStep): Promise<void> {
    if (execution.steps[step.id].status !== "pending") return;

    await this.stateManager.transitionStep(execution, step.id, "running", {
      attempts: execution.steps[step.id].attempts + 1,
      startedAt: new Date().toISOString()
    });
    await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "step.started", stepId: step.id });

    try {
      const result = await this.retryManager.execute(step, async (attempt) => {
        execution.steps[step.id].attempts = attempt;
        await this.stateManager.save(execution);
        return this.stepExecutor.execute(step, execution);
      });

      if (result.wait) {
        await this.stateManager.transitionStep(execution, step.id, "waiting", { output: result.output });
        await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "step.waiting", stepId: step.id, payload: { output: result.output } });
        return;
      }

      execution.context.variables[step.id] = result.output;
      await this.stateManager.transitionStep(execution, step.id, "completed", {
        output: result.output,
        completedAt: new Date().toISOString()
      });
      await this.skipUnselectedBranches(execution, step, result.nextStepIds);
      await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "step.completed", stepId: step.id, payload: { output: result.output } });
    } catch (error) {
      await this.stateManager.transitionStep(execution, step.id, "failed", {
        error: error instanceof Error ? error.message : String(error),
        completedAt: new Date().toISOString()
      });
      await this.eventBus.publish({
        executionId: execution.executionId,
        tenantId: execution.context.tenantId,
        workflowId: execution.workflowId,
        type: "step.failed",
        stepId: step.id,
        payload: { error: error instanceof Error ? error.message : String(error) }
      });
    }
  }

  private readySteps(execution: WorkflowExecution): string[] {
    const skippedOrCompleted = new Set(
      Object.values(execution.steps)
        .filter((state) => state.status === "completed" || state.status === "skipped")
        .map((state) => state.stepId)
    );

    return execution.workflow.steps
      .filter((step) => execution.steps[step.id].status === "pending")
      .filter((step) => step.dependencies.every((dependency) => skippedOrCompleted.has(dependency)))
      .map((step) => step.id);
  }

  private isComplete(execution: WorkflowExecution): boolean {
    return Object.values(execution.steps).every((step) => step.status === "completed" || step.status === "skipped");
  }

  private stepById(execution: WorkflowExecution, stepId: string): WorkflowStep {
    const step = execution.workflow.steps.find((candidate) => candidate.id === stepId);
    if (!step) throw new RuntimeError(`Step '${stepId}' was not found.`, "STEP_NOT_FOUND", 500);
    return step;
  }

  private async skipUnselectedBranches(execution: WorkflowExecution, step: WorkflowStep, selected?: string[]): Promise<void> {
    if (!selected || step.type !== "condition") return;
    const selectedSet = new Set(selected);
    for (const target of step.next.filter((stepId) => !selectedSet.has(stepId))) {
      await this.stateManager.transitionStep(execution, target, "skipped");
      await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "step.skipped", stepId: target });
    }
  }

  private async rollback(execution: WorkflowExecution): Promise<void> {
    const completed = execution.workflow.steps.filter((step) => execution.completedSteps.includes(step.id)).reverse();
    if (!completed.some((step) => step.rollback.enabled)) return;

    await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "workflow.rollback.started" });
    for (const step of completed) {
      if (!step.rollback.enabled || step.rollback.strategy === "none") continue;
      execution.context.variables[`rollback:${step.id}`] = {
        strategy: step.rollback.strategy,
        compensationStepId: step.rollback.compensationStepId
      };
    }
    await this.stateManager.transitionExecution(execution, "rolled_back");
    await this.eventBus.publish({ tenantId: execution.context.tenantId, executionId: execution.executionId, workflowId: execution.workflowId, type: "workflow.rollback.completed" });
  }
}
