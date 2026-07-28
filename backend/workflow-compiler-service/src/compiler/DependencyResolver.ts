import type { ParsedGraph } from "../types/workflow";

export class DependencyResolver {
  dependenciesFor(graph: ParsedGraph, nodeId: string): string[] {
    return (graph.incoming.get(nodeId) ?? []).map((edge) => edge.source).sort();
  }

  nextFor(graph: ParsedGraph, nodeId: string): string[] {
    return (graph.outgoing.get(nodeId) ?? []).map((edge) => edge.target).sort();
  }

  entrypoints(graph: ParsedGraph): string[] {
    const triggerNodes = [...graph.nodes.values()]
      .filter((node) => node.type === "trigger" || node.type === "webhook")
      .map((node) => node.id);

    return triggerNodes.length > 0
      ? triggerNodes.sort()
      : [...graph.nodes.keys()].filter((nodeId) => (graph.incoming.get(nodeId) ?? []).length === 0).sort();
  }
}
