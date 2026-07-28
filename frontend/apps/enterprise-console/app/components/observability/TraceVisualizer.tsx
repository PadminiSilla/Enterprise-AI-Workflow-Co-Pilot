"use client";

import { useMemo } from "react";
import type { TraceSpan } from "../../types/observability";
import { buildTraceTree } from "../../visualization/trace-layout";

export function TraceVisualizer({ traces }: { traces: TraceSpan[] }) {
  const layout = useMemo(() => {
    return buildTraceTree(traces);
  }, [traces]);

  return (
    <div className="overflow-auto rounded-lg border border-white/10 bg-slate-950/90 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Distributed trace tree</h2>
      <svg className="mt-4 min-w-[860px]" viewBox="-80 -40 920 460" role="img" aria-label="Distributed trace tree">
        {layout.links().map((link) => (
          <path
            key={`${link.source.data.id}-${link.target.data.id}`}
            d={`M${link.source.x},${link.source.y} C${link.source.x},${(link.source.y + link.target.y) / 2} ${link.target.x},${(link.source.y + link.target.y) / 2} ${link.target.x},${link.target.y}`}
            fill="none"
            stroke="rgba(148,163,184,.35)"
            strokeWidth="1.5"
          />
        ))}
        {layout.descendants().map((node) => {
          const isError = node.data.status === "error";
          const isPending = node.data.status === "pending";
          return (
            <g key={node.data.id} transform={`translate(${node.x},${node.y})`}>
              <circle r="8" fill={isError ? "#fb7185" : isPending ? "#38bdf8" : "#34d399"} />
              <rect x="14" y="-18" width="190" height="48" rx="6" fill="#0f172a" stroke="rgba(148,163,184,.24)" />
              <text x="24" y="-1" fill="#e2e8f0" fontSize="12" fontWeight="600">
                {node.data.operation}
              </text>
              <text x="24" y="17" fill="#94a3b8" fontSize="11">
                {node.data.service} / {node.data.durationMs}ms
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
