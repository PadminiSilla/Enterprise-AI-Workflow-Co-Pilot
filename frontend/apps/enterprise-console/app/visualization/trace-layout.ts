import { hierarchy, tree, type HierarchyPointNode } from "d3";
import type { TraceSpan } from "../types/observability";

export function buildTraceTree(traces: TraceSpan[]): HierarchyPointNode<TraceSpan> {
  const root: TraceSpan = {
    id: "trace-root",
    traceId: "all-traces",
    service: "collector",
    operation: "Traces",
    status: "ok",
    startedAt: new Date(0).toISOString(),
    durationMs: 0,
    attributes: {},
    children: traces
  };

  return tree<TraceSpan>().size([760, 360])(hierarchy(root));
}
