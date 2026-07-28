import { randomUUID } from "node:crypto";
import type { ExecutableWorkflow, ExecutionContext, ExecutionStatus, StepStatus, WorkflowExecution } from "../types/workflow";
import { ExecutionRepository } from "../repositories/ExecutionRepository";
import { RuntimeError } from "../utils/errors";

export class StateManager {
  constructor(private readonly repository: ExecutionRepository) {}

  async createExecution(params: {
    workflow: ExecutableWorkflow;
    input: Record<string, unknown>;
    tenantId: string;
    ownerId?: string;
    correlationId?: string;
  }): Promise<WorkflowExecution> {
    const now = new Date().toISOString();
    const context: ExecutionContext = {
      tenantId: params.tenantId,
      ownerId: params.ownerId,
      correlationId: params.correlationId ?? randomUUID(),
      input: params.input,
      variables: {}
    };

    const execution: WorkflowExecution = {
      executionId: randomUUID(),
      workflowId: params.workflow.workflowId,
      workflowVersion: params.workflow.version,
      status: "pending",
      currentSteps: [...params.workflow.execution.entrypoints],
      completedSteps: [],
      context,
      workflow: params.workflow,
      steps: Object.fromEntries(
        params.workflow.steps.map((step) => [
          step.id,
          {
            stepId: step.id,
            status: "pending" as StepStatus,
            attempts: 0
          }
        ])
      ),
      createdAt: now,
      updatedAt: now
    };

    await this.repository.saveExecution(execution);
    return execution;
  }

  async getExecution(id: string): Promise<WorkflowExecution> {
    const execution = await this.repository.getExecution(id);
    if (!execution) throw new RuntimeError(`Execution '${id}' was not found.`, "EXECUTION_NOT_FOUND", 404);
    return execution;
  }

  async save(execution: WorkflowExecution): Promise<WorkflowExecution> {
    execution.updatedAt = new Date().toISOString();
    await this.repository.saveExecution(execution);
    return execution;
  }

  async transitionExecution(execution: WorkflowExecution, status: ExecutionStatus): Promise<WorkflowExecution> {
    execution.status = status;
    return this.save(execution);
  }

  async transitionStep(execution: WorkflowExecution, stepId: string, status: StepStatus, patch: Record<string, unknown> = {}): Promise<WorkflowExecution> {
    execution.steps[stepId] = {
      ...execution.steps[stepId],
      stepId,
      status,
      ...patch
    };

    if (status === "completed" && !execution.completedSteps.includes(stepId)) {
      execution.completedSteps.push(stepId);
    }

    if (status === "failed") {
      execution.failedStepId = stepId;
    }

    return this.save(execution);
  }
}
