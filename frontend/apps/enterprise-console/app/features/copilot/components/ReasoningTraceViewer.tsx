import { BrainCircuit } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { CopilotContext } from "../types";

export function ReasoningTraceViewer({ context }: { context: CopilotContext }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Reasoning Trace Viewer" eyebrow="AI visibility" action={<BrainCircuit className="h-5 w-5 text-cyan-300" />} />
      <div className="space-y-3 p-4">
        {context.traces.map((trace) => (
          <article key={trace.id} className="rounded-lg border border-white/10 bg-neutral-900 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-white">{trace.step}</p>
              <span className="text-xs text-slate-500">{Math.round(trace.confidence * 100)}% confidence</span>
            </div>
            <p className="mt-2 text-sm text-slate-400">{trace.observation}</p>
            <p className="mt-2 text-sm text-cyan-100">{trace.decision}</p>
          </article>
        ))}
      </div>
    </ProductSurface>
  );
}
