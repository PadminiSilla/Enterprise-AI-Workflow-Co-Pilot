import { randomUUID } from "node:crypto";
import type { DiagramGraph, ParsedGraph, ValidationIssue } from "../types/workflow";
import { WorkflowCompilerError } from "../utils/errors";

export class GraphParser {
  parse(input: DiagramGraph): ParsedGraph {
    const issues: ValidationIssue[] = [];
    const nodes = new Map(input.nodes.map((node) => [node.id, node]));

    if (nodes.size !== input.nodes.length) {
      issues.push({
        code: "DUPLICATE_NODE_ID",
        message: "Node ids must be unique.",
        path: "nodes",
        severity: "error"
      });
    }

    const incoming = new Map<string, typeof input.edges>();
    const outgoing = new Map<string, typeof input.edges>();

    for (const node of input.nodes) {
      incoming.set(node.id, []);
      outgoing.set(node.id, []);
    }

    input.edges.forEach((edge, index) => {
      if (!nodes.has(edge.source)) {
        issues.push({
          code: "EDGE_SOURCE_NOT_FOUND",
          message: `Edge source '${edge.source}' does not reference a known node.`,
          path: `edges.${index}.source`,
          severity: "error"
        });
      }
      if (!nodes.has(edge.target)) {
        issues.push({
          code: "EDGE_TARGET_NOT_FOUND",
          message: `Edge target '${edge.target}' does not reference a known node.`,
          path: `edges.${index}.target`,
          severity: "error"
        });
      }
      if (edge.source === edge.target) {
        issues.push({
          code: "SELF_LOOP",
          message: `Node '${edge.source}' cannot point to itself.`,
          path: `edges.${index}`,
          severity: "error"
        });
      }

      outgoing.get(edge.source)?.push(edge);
      incoming.get(edge.target)?.push(edge);
    });

    if (issues.some((issue) => issue.severity === "error")) {
      throw new WorkflowCompilerError("Graph parsing failed.", issues);
    }

    return {
      workflowId: input.workflowId ?? `wf_${randomUUID()}`,
      name: input.name ?? "Compiled workflow",
      version: input.version ?? "1.0.0",
      nodes,
      edges: input.edges,
      incoming,
      outgoing,
      metadata: input.metadata ?? {}
    };
  }
}
