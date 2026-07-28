import type { ParsedGraph, ValidationIssue } from "../types/workflow";
import { WorkflowCompilerError } from "../utils/errors";

export class CycleDetector {
  assertAcyclic(graph: ParsedGraph): void {
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const stack: string[] = [];

    const visit = (nodeId: string): void => {
      if (visiting.has(nodeId)) {
        const cycleStart = stack.indexOf(nodeId);
        const cycle = [...stack.slice(cycleStart), nodeId].join(" -> ");
        const issue: ValidationIssue = {
          code: "CYCLE_DETECTED",
          message: `Workflow graph contains a cycle: ${cycle}`,
          path: `nodes.${nodeId}`,
          severity: "error"
        };
        throw new WorkflowCompilerError("Cycle detection failed.", [issue]);
      }

      if (visited.has(nodeId)) return;

      visiting.add(nodeId);
      stack.push(nodeId);

      for (const edge of graph.outgoing.get(nodeId) ?? []) {
        visit(edge.target);
      }

      stack.pop();
      visiting.delete(nodeId);
      visited.add(nodeId);
    };

    for (const nodeId of graph.nodes.keys()) {
      visit(nodeId);
    }
  }
}
