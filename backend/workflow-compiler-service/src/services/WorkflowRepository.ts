import type { ExecutableWorkflow } from "../types/workflow";

export class WorkflowRepository {
  private readonly workflows = new Map<string, ExecutableWorkflow>();

  save(workflow: ExecutableWorkflow): ExecutableWorkflow {
    this.workflows.set(workflow.workflowId, workflow);
    return workflow;
  }

  findById(workflowId: string): ExecutableWorkflow | undefined {
    return this.workflows.get(workflowId);
  }
}
