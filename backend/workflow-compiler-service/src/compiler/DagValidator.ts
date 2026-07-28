import type { ParsedGraph, ValidationIssue } from "../types/workflow";
import { WorkflowCompilerError } from "../utils/errors";

export class DagValidator {
  validate(graph: ParsedGraph): void {
    const issues: ValidationIssue[] = [];
    const roots = [...graph.nodes.keys()].filter((nodeId) => (graph.incoming.get(nodeId) ?? []).length === 0);
    const triggerCount = [...graph.nodes.values()].filter((node) => node.type === "trigger" || node.type === "webhook").length;

    if (roots.length === 0) {
      issues.push({
        code: "NO_ENTRYPOINT",
        message: "Workflow must have at least one entrypoint node with no dependencies.",
        severity: "error"
      });
    }

    if (triggerCount === 0) {
      issues.push({
        code: "MISSING_TRIGGER",
        message: "Workflow should include at least one trigger or webhook node.",
        severity: "warning"
      });
    }

    for (const [nodeId, node] of graph.nodes) {
      const incoming = graph.incoming.get(nodeId) ?? [];
      const outgoing = graph.outgoing.get(nodeId) ?? [];

      if ((node.type === "trigger" || node.type === "webhook") && incoming.length > 0) {
        issues.push({
          code: "ENTRYPOINT_HAS_DEPENDENCY",
          message: `Entrypoint node '${nodeId}' cannot have incoming edges.`,
          path: `nodes.${nodeId}`,
          severity: "error"
        });
      }

      if (node.type === "condition" && outgoing.length < 2) {
        issues.push({
          code: "CONDITION_BRANCHES_REQUIRED",
          message: `Condition node '${nodeId}' must have at least two outgoing branches.`,
          path: `nodes.${nodeId}`,
          severity: "error"
        });
      }

      if (node.type === "loop" && !node.config?.iterator && !node.config?.while) {
        issues.push({
          code: "LOOP_CONFIG_RECOMMENDED",
          message: `Loop node '${nodeId}' should define 'iterator' or 'while' config for runtime execution.`,
          path: `nodes.${nodeId}.config`,
          severity: "warning"
        });
      }

      if (node.type === "parallel" && outgoing.length < 2) {
        issues.push({
          code: "PARALLEL_FANOUT_REQUIRED",
          message: `Parallel node '${nodeId}' must fan out to at least two steps.`,
          path: `nodes.${nodeId}`,
          severity: "error"
        });
      }
    }

    if (issues.some((issue) => issue.severity === "error")) {
      throw new WorkflowCompilerError("DAG validation failed.", issues);
    }
  }
}
