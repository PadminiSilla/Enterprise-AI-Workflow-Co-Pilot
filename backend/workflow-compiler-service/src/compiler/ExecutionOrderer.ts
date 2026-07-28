import type { ParsedGraph, ValidationIssue } from "../types/workflow";
import { WorkflowCompilerError } from "../utils/errors";

export class ExecutionOrderer {
  order(graph: ParsedGraph): string[] {
    const inDegree = new Map<string, number>();

    for (const nodeId of graph.nodes.keys()) {
      inDegree.set(nodeId, (graph.incoming.get(nodeId) ?? []).length);
    }

    const queue = [...inDegree.entries()]
      .filter(([, degree]) => degree === 0)
      .map(([nodeId]) => nodeId)
      .sort();
    const ordering: string[] = [];

    while (queue.length > 0) {
      const nodeId = queue.shift() as string;
      ordering.push(nodeId);

      for (const edge of graph.outgoing.get(nodeId) ?? []) {
        const nextDegree = (inDegree.get(edge.target) ?? 0) - 1;
        inDegree.set(edge.target, nextDegree);
        if (nextDegree === 0) {
          queue.push(edge.target);
          queue.sort();
        }
      }
    }

    if (ordering.length !== graph.nodes.size) {
      const issue: ValidationIssue = {
        code: "ORDERING_FAILED",
        message: "Could not produce a complete execution ordering.",
        severity: "error"
      };
      throw new WorkflowCompilerError("Execution ordering failed.", [issue]);
    }

    return ordering;
  }
}
