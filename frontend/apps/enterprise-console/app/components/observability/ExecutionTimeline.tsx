"use client";

import { Clock, RotateCcw } from "lucide-react";
import type { ExecutionStep } from "../../types/observability";
import { StatusBadge } from "./StatusBadge";

export function ExecutionTimeline({ steps }: { steps: ExecutionStep[] }) {
  const maxDuration = Math.max(...steps.map((step) => step.durationMs), 1);

  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
      <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Execution timeline</h2>
      <div className="mt-4 space-y-3">
        {steps.map((step) => (
          <div key={step.id} className="grid gap-3 rounded-lg border border-white/10 bg-slate-900/80 p-3 lg:grid-cols-[220px_1fr_160px]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-white">{step.name}</p>
                <StatusBadge status={step.status} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{step.agent ?? "Runtime engine"}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-sky-400" style={{ width: `${Math.max(4, (step.durationMs / maxDuration) * 100)}%` }} />
              </div>
              <span className="w-20 text-right text-xs text-slate-400">{(step.durationMs / 1000).toFixed(1)}s</span>
            </div>
            <div className="flex items-center justify-end gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {step.metrics.latencyMs}ms
              </span>
              <span className="flex items-center gap-1 text-amber-300">
                <RotateCcw className="h-3 w-3" />
                {step.retries}
              </span>
            </div>
            {step.failureReason && <p className="lg:col-span-3 rounded-md border border-rose-400/20 bg-rose-400/10 px-3 py-2 text-sm text-rose-200">{step.failureReason}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
