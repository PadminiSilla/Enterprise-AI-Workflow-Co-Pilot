import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { CopilotContext } from "../types";

export function FailureDiagnosisPanel({ context }: { context: CopilotContext }) {
  const degraded = context.activeAgents.filter((agent) => agent.status !== "online");

  return (
    <ProductSurface>
      <SurfaceHeader title="Failure Diagnosis" eyebrow="Runtime assistant" action={<AlertTriangle className="h-5 w-5 text-amber-300" />} />
      <div className="space-y-3 p-4">
        <div className="rounded-lg border border-amber-400/20 bg-amber-400/10 p-4">
          <p className="font-medium text-amber-100">{degraded.length ? `${degraded.length} degraded dependency detected` : "No critical failure detected"}</p>
          <p className="mt-1 text-sm text-amber-100/75">Replay-aware diagnosis checks agent queue depth, missing events, approval wait states, and memory retrieval latency.</p>
        </div>
        {context.traces.map((trace) => (
          <div key={trace.id} className="flex gap-3 rounded-lg border border-white/10 bg-neutral-900 p-3 text-sm">
            <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-300" />
            <div>
              <p className="font-medium text-white">{trace.step}</p>
              <p className="text-slate-400">{trace.decision}</p>
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}
