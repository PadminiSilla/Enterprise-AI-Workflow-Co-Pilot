"use client";

import { Loader2 } from "lucide-react";
import { MetricsDashboard } from "../../../components/observability/MetricsDashboard";
import { ObservabilityHeader } from "../../../components/observability/ObservabilityHeader";
import { useRuntimeAnalytics } from "../../../hooks/useObservability";

export default function RuntimeAnalyticsPage() {
  const { data: analytics, isLoading, isError } = useRuntimeAnalytics();

  return (
    <div className="page-grid">
      <ObservabilityHeader title="Runtime analytics" description="Tenant-aware runtime metrics for throughput, latency, retries, cost and failure posture." />
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-sky-300" />}
      {isError && <p className="rounded-md border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">Runtime analytics could not be refreshed.</p>}
      {analytics && <MetricsDashboard analytics={analytics} />}
      {analytics && (
        <section className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Tenant breakdown</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {analytics.tenantBreakdown.map((tenant) => (
              <article key={tenant.tenant} className="rounded-lg border border-white/10 bg-slate-900/80 p-4">
                <p className="font-semibold text-white">{tenant.tenant}</p>
                <p className="mt-3 text-2xl font-semibold text-sky-200">{tenant.executions}</p>
                <p className="mt-1 text-sm text-slate-400">{tenant.errorRate}% error rate</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
