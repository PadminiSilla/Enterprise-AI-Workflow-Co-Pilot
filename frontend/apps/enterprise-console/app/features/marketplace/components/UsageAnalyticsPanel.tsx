import { BarChart3 } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { MarketplaceTemplate } from "../types";

export function UsageAnalyticsPanel({ template }: { template: MarketplaceTemplate }) {
  const analytics = template.analytics;
  return (
    <ProductSurface>
      <SurfaceHeader title="Usage Analytics" eyebrow="Observability platform" action={<BarChart3 className="h-5 w-5 text-cyan-300" />} />
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">{analytics.executions.toLocaleString()}</p><p className="text-xs text-slate-400">executions</p></div>
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">{(analytics.successRate * 100).toFixed(1)}%</p><p className="text-xs text-slate-400">success</p></div>
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">{analytics.avgLatencyMs}ms</p><p className="text-xs text-slate-400">avg latency</p></div>
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">${analytics.monthlySavingsUsd.toLocaleString()}</p><p className="text-xs text-slate-400">monthly savings</p></div>
      </div>
    </ProductSurface>
  );
}
