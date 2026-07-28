import type { CompileRequest } from "../schemas/workflowSchemas";
import { GraphCompiler } from "../compiler/GraphCompiler";
import type { ExecutableWorkflow, ValidationResult } from "../types/workflow";
import { WorkflowValidator } from "../validators/WorkflowValidator";
import { WorkflowQueue } from "./WorkflowQueue";
import { WorkflowRepository } from "./WorkflowRepository";
import logger from "../utils/logger";

export class WorkflowCompilerService {
  constructor(
    private readonly compiler = new GraphCompiler(),
    private readonly validator = new WorkflowValidator(),
    private readonly repository = new WorkflowRepository(),
    private readonly queue?: WorkflowQueue
  ) {}

  async compile(request: CompileRequest): Promise<ExecutableWorkflow> {
    const workflow = this.compiler.compile(request);
    this.repository.save(workflow);

    if (request.options?.enqueue && this.queue) {
      await this.queue.enqueueCompiledWorkflow(workflow).catch((error) => {
        logger.error({ error, workflowId: workflow.workflowId }, "Failed to enqueue compiled workflow");
        throw error;
      });
    }

    return workflow;
  }

  validate(input: unknown): ValidationResult {
    return this.validator.validate(input);
  }

  getWorkflow(workflowId: string): ExecutableWorkflow | undefined {
    return this.repository.findById(workflowId);
  }
}
