"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RuntimeAnalytics } from "../../types/observability";

export function MetricsDashboard({ analytics }: { analytics: RuntimeAnalytics }) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {analytics.metrics.map((metric) => (
          <div key={metric.label} className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{metric.label}</p>
            <div className="mt-3 flex items-end justify-between gap-3">
              <span className="text-2xl font-semibold text-white">{metric.value}</span>
              <span className={metric.tone === "bad" ? "text-sm text-rose-300" : metric.tone === "warn" ? "text-sm text-amber-300" : "text-sm text-emerald-300"}>{metric.delta}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Runtime throughput</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.throughput}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="time" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ background: "#020617", border: "1px solid rgba(148,163,184,.24)" }} />
                <Area type="monotone" dataKey="executions" stroke="#38bdf8" fill="#38bdf833" />
                <Area type="monotone" dataKey="retries" stroke="#f59e0b" fill="#f59e0b22" />
                <Area type="monotone" dataKey="failures" stroke="#fb7185" fill="#fb718522" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">Step latency bands</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.latencyBands}>
                <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                <XAxis dataKey="band" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ background: "#020617", border: "1px solid rgba(148,163,184,.24)" }} />
                <Bar dataKey="count" fill="#34d399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
