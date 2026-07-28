import { compileRequestSchema } from "../schemas/workflowSchemas";
import type { CompileRequest } from "../schemas/workflowSchemas";
import type { ExecutableWorkflow } from "../types/workflow";
import { WorkflowCompilerError } from "../utils/errors";
import { CycleDetector } from "./CycleDetector";
import { DagValidator } from "./DagValidator";
import { ExecutionOrderer } from "./ExecutionOrderer";
import { GraphParser } from "./GraphParser";
import { WorkflowSerializer } from "./WorkflowSerializer";

export class GraphCompiler {
  constructor(
    private readonly parser = new GraphParser(),
    private readonly cycleDetector = new CycleDetector(),
    private readonly dagValidator = new DagValidator(),
    private readonly orderer = new ExecutionOrderer(),
    private readonly serializer = new WorkflowSerializer()
  ) {}

  compile(input: unknown): ExecutableWorkflow {
    const request = compileRequestSchema.safeParse(input);
    if (!request.success) {
      throw new WorkflowCompilerError(
        "Compile request schema validation failed.",
        request.error.issues.map((issue) => ({
          code: "SCHEMA_VALIDATION_ERROR",
          message: issue.message,
          path: issue.path.join("."),
          severity: "error"
        })),
        400
      );
    }

    const graph = this.parser.parse(request.data);
    this.cycleDetector.assertAcyclic(graph);
    this.dagValidator.validate(graph);
    const ordering = this.orderer.order(graph);

    return this.serializer.serialize(graph, ordering, request.data, this.tagsFrom(request.data));
  }

  private tagsFrom(request: CompileRequest): string[] {
    return request.options?.tags ?? [];
  }
}
