import type { ValidationIssue } from "../types/workflow";

export class WorkflowCompilerError extends Error {
  public readonly statusCode: number;
  public readonly issues: ValidationIssue[];

  constructor(message: string, issues: ValidationIssue[], statusCode = 422) {
    super(message);
    this.name = "WorkflowCompilerError";
    this.statusCode = statusCode;
    this.issues = issues;
  }
}
