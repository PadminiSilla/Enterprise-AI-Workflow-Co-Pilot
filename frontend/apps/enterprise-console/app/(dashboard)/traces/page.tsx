"use client";

import { Loader2 } from "lucide-react";
import { ObservabilityHeader } from "../../components/observability/ObservabilityHeader";
import { TraceVisualizer } from "../../components/observability/TraceVisualizer";
import { StatusBadge } from "../../components/observability/StatusBadge";
import { useTraces } from "../../hooks/useObservability";

export default function TracesPage() {
  const { data: traces = [], isLoading, isError } = useTraces();

  return (
    <div className="page-grid">
      <ObservabilityHeader title="Distributed traces" description="Trace cross-service execution paths across the event bus, runtime engine, agent registry and analytics services." />
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-sky-300" />}
      {isError && <p className="rounded-md border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">Trace data could not be refreshed.</p>}
      <TraceVisualizer traces={traces} />
      <div className="grid gap-3 lg:grid-cols-2">
        {traces.map((trace) => (
          <article key={trace.id} className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-white">{trace.operation}</h2>
                <p className="mt-1 font-mono text-xs text-slate-500">{trace.traceId}</p>
              </div>
              <StatusBadge status={trace.status === "ok" ? "succeeded" : trace.status === "error" ? "failed" : "running"} />
            </div>
            <div className="mt-4 grid gap-2 text-sm text-slate-400">
              <span>{trace.service}</span>
              <span>{trace.durationMs}ms</span>
              <span>{trace.children?.length ?? 0} child spans</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
