import { z } from "zod";
import { diagramGraphSchema } from "../schemas/workflowSchemas";
import type { DiagramGraph, ValidationIssue, ValidationResult } from "../types/workflow";
import { WorkflowCompilerError } from "../utils/errors";
import { CycleDetector } from "../compiler/CycleDetector";
import { DagValidator } from "../compiler/DagValidator";
import { ExecutionOrderer } from "../compiler/ExecutionOrderer";
import { GraphParser } from "../compiler/GraphParser";

export class WorkflowValidator {
  constructor(
    private readonly parser = new GraphParser(),
    private readonly dagValidator = new DagValidator(),
    private readonly cycleDetector = new CycleDetector(),
    private readonly orderer = new ExecutionOrderer()
  ) {}

  validate(input: unknown): ValidationResult {
    const parsed = diagramGraphSchema.safeParse(input);
    if (!parsed.success) {
      return {
        valid: false,
        issues: this.fromZodError(parsed.error)
      };
    }

    try {
      const graph = this.parser.parse(parsed.data as DiagramGraph);
      this.cycleDetector.assertAcyclic(graph);
      this.dagValidator.validate(graph);
      const ordering = this.orderer.order(graph);

      return {
        valid: true,
        issues: [],
        workflowId: graph.workflowId,
        ordering
      };
    } catch (error) {
      if (error instanceof WorkflowCompilerError) {
        return {
          valid: false,
          issues: error.issues,
          workflowId: parsed.data.workflowId
        };
      }

      return {
        valid: false,
        issues: [
          {
            code: "UNKNOWN_VALIDATION_ERROR",
            message: error instanceof Error ? error.message : "Unknown validation error.",
            severity: "error"
          }
        ]
      };
    }
  }

  private fromZodError(error: z.ZodError): ValidationIssue[] {
    return error.issues.map((issue) => ({
      code: "SCHEMA_VALIDATION_ERROR",
      message: issue.message,
      path: issue.path.join("."),
      severity: "error"
    }));
  }
}
