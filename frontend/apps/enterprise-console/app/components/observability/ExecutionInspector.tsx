"use client";

import { AlertTriangle, Binary, FileText } from "lucide-react";
import type { Execution } from "../../types/observability";
import { StatusBadge } from "./StatusBadge";

export function ExecutionInspector({ execution }: { execution: Execution }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
      <section className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-white">{execution.workflowName}</h2>
            <p className="mt-1 font-mono text-xs text-slate-500">{execution.correlationId}</p>
          </div>
          <StatusBadge status={execution.status} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Metric label="Tenant" value={execution.tenantId} />
          <Metric label="Started" value={new Date(execution.startedAt).toLocaleTimeString()} />
          <Metric label="Steps" value={String(execution.steps.length)} />
        </div>
        <div className="mt-4 space-y-2">
          {execution.steps.filter((step) => step.failureReason).map((step) => (
            <div key={step.id} className="flex gap-2 rounded-md border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{step.failureReason}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
          <FileText className="h-4 w-4" />
          Live logs
        </h2>
        <div className="mt-4 max-h-64 space-y-2 overflow-auto pr-1">
          {execution.logs.map((log) => (
            <div key={log.id} className="rounded-md bg-slate-900 p-3 font-mono text-xs text-slate-300">
              <span className={log.level === "error" ? "text-rose-300" : log.level === "warn" ? "text-amber-300" : "text-sky-300"}>{log.level}</span>
              <span className="ml-2 text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</span>
              <p className="mt-2 whitespace-pre-wrap">{log.message}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-slate-950/90 p-4 xl:col-span-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
          <Binary className="h-4 w-4" />
          AI reasoning traces
        </h2>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {execution.reasoning.map((trace) => (
            <article key={trace.id} className="rounded-lg border border-white/10 bg-slate-900/80 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-white">{trace.agent}</p>
                <span className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300">{trace.phase}</span>
              </div>
              <p className="mt-3 text-sm leading-6 text-slate-300">{trace.summary}</p>
              <div className="mt-3 flex justify-between text-xs text-slate-500">
                <span>{trace.tokens} tokens</span>
                <span>{Math.round(trace.confidence * 100)}% confidence</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-white/10 bg-slate-900 p-3">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-2 truncate text-sm font-semibold text-slate-100">{value}</p>
    </div>
  );
}
