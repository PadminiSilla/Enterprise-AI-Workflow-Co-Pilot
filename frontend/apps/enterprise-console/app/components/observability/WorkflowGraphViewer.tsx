"use client";

import "reactflow/dist/style.css";

import ReactFlow, { Background, Controls, MiniMap, type Edge, type Node } from "reactflow";
import { GitBranch, RotateCcw } from "lucide-react";
import type { WorkflowGraph, WorkflowNode } from "../../types/observability";

const statusColors: Record<WorkflowNode["status"], string> = {
  queued: "#64748b",
  running: "#38bdf8",
  succeeded: "#34d399",
  failed: "#fb7185",
  retrying: "#f59e0b",
  cancelled: "#a1a1aa",
  blocked: "#e879f9",
  idle: "#94a3b8"
};

function nodeStyle(node: WorkflowNode) {
  return {
    border: `1px solid ${statusColors[node.status]}`,
    background: "#020617",
    color: "#e2e8f0",
    borderRadius: 8,
    width: 190,
    boxShadow: node.status === "running" ? "0 0 0 4px rgba(56,189,248,.12)" : "none"
  };
}

export function WorkflowGraphViewer({ graph }: { graph: WorkflowGraph }) {
  const nodes: Node[] = graph.nodes.map((node, index) => ({
    id: node.id,
    position: { x: (index % 3) * 260, y: Math.floor(index / 3) * 150 },
    data: {
      label: (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4" />
            <span className="text-sm font-semibold">{node.label}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] uppercase text-slate-400">
            <span>{node.type}</span>
            <span>{node.status}</span>
          </div>
          {!!node.retries && (
            <div className="flex items-center gap-1 text-xs text-amber-300">
              <RotateCcw className="h-3 w-3" />
              {node.retries} retries
            </div>
          )}
        </div>
      )
    },
    style: nodeStyle(node)
  }));

  const edges: Edge[] = graph.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    animated: edge.status === "active",
    style: { stroke: edge.status === "failed" ? "#fb7185" : edge.status === "complete" ? "#34d399" : "#64748b" }
  }));

  return (
    <div className="h-[520px] overflow-hidden rounded-lg border border-white/10 bg-slate-950">
      <ReactFlow nodes={nodes} edges={edges} fitView minZoom={0.35}>
        <Background color="#334155" gap={18} />
        <Controls />
        <MiniMap nodeColor={(node) => String(node.style?.border ?? "#38bdf8").split(" ").pop() ?? "#38bdf8"} />
      </ReactFlow>
    </div>
  );
}
