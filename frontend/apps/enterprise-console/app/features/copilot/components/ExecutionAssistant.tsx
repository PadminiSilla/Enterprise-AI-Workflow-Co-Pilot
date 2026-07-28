import { ActivitySquare } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { PlatformSnapshot } from "../../../types/platform";

export function ExecutionAssistant({ snapshot }: { snapshot: PlatformSnapshot }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Execution Assistant" eyebrow="Orchestration runtime" action={<ActivitySquare className="h-5 w-5 text-cyan-300" />} />
      <div className="grid gap-3 p-4 sm:grid-cols-4">
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">{snapshot.workflows.activeRuns}</p><p className="text-xs text-slate-400">active runs</p></div>
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">{(snapshot.workflows.successRate * 100).toFixed(1)}%</p><p className="text-xs text-slate-400">success</p></div>
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">{(snapshot.workflows.p95LatencyMs / 1000).toFixed(1)}s</p><p className="text-xs text-slate-400">p95</p></div>
        <div className="rounded-lg bg-neutral-900 p-3"><p className="text-2xl font-semibold text-white">${snapshot.workflows.costToday.toLocaleString()}</p><p className="text-xs text-slate-400">cost</p></div>
      </div>
    </ProductSurface>
  );
}
