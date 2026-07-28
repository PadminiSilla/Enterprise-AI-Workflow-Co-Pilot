"use client";

import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "../../components/ui/card";
import { SectionHeader } from "../../components/SectionHeader";
import { getAnalyticsData } from "../../lib/api";

const colors = ["#38bdf8", "#a78bfa", "#fb7185"];

export default function AnalyticsPage() {
  const { data } = useQuery({ queryKey: ["analytics"], queryFn: getAnalyticsData, staleTime: 10000 });
  const analytics = data ?? { performance: [], funnel: [] };

  return (
    <div className="page-grid">
      <Card>
        <SectionHeader title="Analytics" description="Analyze tenant adoption, engagement and funnel conversion." />
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-6">
            <h3 className="text-sm uppercase tracking-[0.3em] text-slate-400">Performance distribution</h3>
            <div className="mt-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.performance} margin={{ left: -20, right: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid rgba(148,163,184,0.16)" }} />
                  <Bar dataKey="value" radius={[12, 12, 0, 0]}>
                    {analytics.performance.map((entry, index) => (
                      <Cell key={entry.name} fill={colors[index % colors.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/90 p-6">
            <h3 className="text-sm uppercase tracking-[0.3em] text-slate-400">Funnel progression</h3>
            <div className="mt-6 space-y-4">
              {analytics.funnel.map((step) => (
                <div key={step.step} className="rounded-3xl bg-slate-900/80 p-4">
                  <div className="flex items-center justify-between gap-3 text-sm text-slate-300">
                    <span>{step.step}</span>
                    <span className="font-semibold text-white">{step.count}</span>
                  </div>
                  <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.min(100, (step.count / 240) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
