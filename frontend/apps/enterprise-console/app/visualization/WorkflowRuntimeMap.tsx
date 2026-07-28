"use client";

import ReactFlow, { Background, Controls, MiniMap, type Edge, type Node } from "reactflow";
import "reactflow/dist/style.css";
import type { WorkflowEdge, WorkflowNode } from "../types/platform";
import { RiskBadge } from "../components/platform/PlatformPrimitives";

function nodeColor(kind: WorkflowNode["kind"]) {
  return {
    trigger: "#22d3ee",
    agent: "#a7f3d0",
    tool: "#fde68a",
    decision: "#c4b5fd",
    approval: "#fda4af",
    memory: "#93c5fd",
    event: "#f0abfc"
  }[kind];
}

export function WorkflowRuntimeMap({
  nodes,
  edges,
  onSelect
}: {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  onSelect?: (nodeId: string) => void;
}) {
  const flowNodes: Node[] = nodes.map((node, index) => ({
    id: node.id,
    position: { x: (index % 3) * 260, y: Math.floor(index / 3) * 170 },
    data: {
      label: (
        <div className="w-48">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-semibold text-white">{node.label}</span>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: nodeColor(node.kind) }} />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
            <span>{node.kind}</span>
            <span>{node.latencyMs}ms</span>
          </div>
          <div className="mt-2">
            <RiskBadge risk={node.risk} />
          </div>
        </div>
      )
    },
    style: {
      background: "#18181b",
      border: "1px solid rgba(255,255,255,0.14)",
      borderRadius: 8,
      padding: 0,
      color: "#fff",
      width: 220
    }
  }));

  const flowEdges: Edge[] = edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    animated: true,
    style: { stroke: "#67e8f9" }
  }));

  return (
    <div className="h-[520px] overflow-hidden rounded-lg border border-white/10 bg-zinc-950">
      <ReactFlow nodes={flowNodes} edges={flowEdges} fitView onNodeClick={(_, node) => onSelect?.(node.id)}>
        <Background color="#334155" gap={18} />
        <MiniMap nodeColor="#155e75" maskColor="rgba(0,0,0,0.55)" />
        <Controls />
      </ReactFlow>
    </div>
  );
}
