"use client";

import * as d3 from "d3";
import { useMemo } from "react";
import type { ReasoningTrace } from "../types/platform";

export function TraceDecisionTimeline({ traces }: { traces: ReasoningTrace[] }) {
  const bars = useMemo(() => {
    const width = 420;
    const scale = d3.scaleLinear().domain([0, 1]).range([24, width]);
    return traces.map((trace) => ({ ...trace, width: scale(trace.confidence) }));
  }, [traces]);

  return (
    <div className="space-y-3">
      {bars.map((trace) => (
        <div key={trace.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-white">{trace.step}</p>
            <span className="text-xs text-slate-400">{trace.timestamp}</span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-800">
            <div className="h-2 rounded-full bg-cyan-300" style={{ width: `${Math.min(100, trace.confidence * 100)}%` }} />
          </div>
          <p className="mt-3 text-sm text-slate-300">{trace.decision}</p>
          <p className="mt-1 text-xs text-slate-500">{trace.observation}</p>
        </div>
      ))}
    </div>
  );
}
