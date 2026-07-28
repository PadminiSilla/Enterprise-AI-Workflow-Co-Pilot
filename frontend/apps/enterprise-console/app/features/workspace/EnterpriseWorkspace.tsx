"use client";

import { Activity, Coins, Gauge, ShieldCheck } from "lucide-react";
import { ProductSurface, MetricTile, SurfaceHeader, RiskBadge } from "../../components/platform/PlatformPrimitives";
import { usePlatformSocket } from "../../hooks/usePlatformSocket";
import type { PlatformSnapshot } from "../../types/platform";

export function EnterpriseWorkspace({ snapshot }: { snapshot: PlatformSnapshot }) {
  usePlatformSocket();
  return (
    <div className="grid gap-4 xl:grid-cols-[1.45fr_0.55fr]">
      <div className="grid gap-4 md:grid-cols-4">
        <MetricTile label="Active runs" value={String(snapshot.workflows.activeRuns)} detail="Live orchestrations" />
        <MetricTile label="Success rate" value={`${(snapshot.workflows.successRate * 100).toFixed(1)}%`} detail="24h rolling" />
        <MetricTile label="Cost today" value={`$${snapshot.workflows.costToday.toLocaleString()}`} detail="All tenants" />
        <MetricTile label="P95 latency" value={`${(snapshot.workflows.p95LatencyMs / 1000).toFixed(1)}s`} detail="Runtime engine" />
      </div>

      <ProductSurface>
        <SurfaceHeader title={snapshot.tenant.name} eyebrow="Tenant context" />
        <div className="grid gap-3 p-4 text-sm text-slate-300">
          <div className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-cyan-300" /> {snapshot.tenant.rbacProfile}</div>
          <div className="flex items-center gap-3"><Gauge className="h-4 w-4 text-emerald-300" /> {snapshot.tenant.region}</div>
          <div className="flex items-center gap-3"><Coins className="h-4 w-4 text-amber-300" /> {snapshot.tenant.plan}</div>
          <div className="flex items-center gap-3"><Activity className="h-4 w-4 text-fuchsia-300" /> RBAC-aware controls enabled</div>
        </div>
      </ProductSurface>

      <ProductSurface className="xl:col-span-2">
        <SurfaceHeader title="Optimization queue" eyebrow="Autonomous planning" />
        <div className="divide-y divide-white/10">
          {snapshot.recommendations.map((recommendation) => (
            <div key={recommendation.id} className="flex flex-wrap items-start justify-between gap-4 p-4">
              <div>
                <p className="font-medium text-white">{recommendation.title}</p>
                <p className="mt-1 max-w-3xl text-sm text-slate-400">{recommendation.description}</p>
              </div>
              <RiskBadge risk={recommendation.severity} />
            </div>
          ))}
        </div>
      </ProductSurface>
    </div>
  );
}
