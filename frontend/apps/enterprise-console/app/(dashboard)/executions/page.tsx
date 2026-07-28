"use client";

import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { ObservabilityHeader } from "../../components/observability/ObservabilityHeader";
import { MetricsDashboard } from "../../components/observability/MetricsDashboard";
import { EventStreamPanel } from "../../components/observability/EventStreamPanel";
import { StatusBadge } from "../../components/observability/StatusBadge";
import { useExecutions, useObservabilitySnapshot } from "../../hooks/useObservability";
import { useObservabilityStore } from "../../store/observability-store";

export default function ExecutionsPage() {
  const search = useObservabilityStore((state) => state.search);
  const snapshot = useObservabilitySnapshot();
  const { data: executions = [], isLoading, isError } = useExecutions(search);
  const events = useObservabilityStore((state) => state.events);

  return (
    <div className="page-grid">
      <ObservabilityHeader title="Execution observability" description="Live workflow execution control plane with status, retries, failure diagnostics and correlation tracing." />
      {snapshot.data?.analytics && <MetricsDashboard analytics={snapshot.data.analytics} />}

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <section className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Workflow executions</h2>
            {isLoading && <Loader2 className="h-4 w-4 animate-spin text-sky-300" />}
          </div>
          {isError && <p className="mt-4 rounded-md border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">Execution data could not be refreshed.</p>}
          <div className="mt-4 overflow-hidden rounded-lg border border-white/10">
            <div className="grid grid-cols-[1.2fr_1fr_120px_160px_40px] gap-3 bg-slate-900 px-4 py-3 text-xs uppercase tracking-[0.2em] text-slate-500 max-lg:hidden">
              <span>Workflow</span>
              <span>Correlation</span>
              <span>Status</span>
              <span>Updated</span>
              <span />
            </div>
            <div className="divide-y divide-white/10">
              {executions.map((execution) => (
                <Link key={execution.id} href={`/executions/${execution.id}`} className="grid gap-3 px-4 py-4 text-sm transition hover:bg-slate-900/80 lg:grid-cols-[1.2fr_1fr_120px_160px_40px] lg:items-center">
                  <div>
                    <p className="font-semibold text-white">{execution.workflowName}</p>
                    <p className="mt-1 text-xs text-slate-500">{execution.id} / {execution.tenantId}</p>
                  </div>
                  <span className="font-mono text-xs text-slate-400">{execution.correlationId}</span>
                  <StatusBadge status={execution.status} />
                  <span className="text-slate-400">{new Date(execution.updatedAt).toLocaleTimeString()}</span>
                  <ArrowRight className="h-4 w-4 text-slate-500" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <EventStreamPanel events={events.slice(0, 8)} compact />
      </div>
    </div>
  );
}
