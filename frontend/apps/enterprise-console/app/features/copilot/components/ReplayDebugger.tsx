import { StepBack, StepForward } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { CopilotContext } from "../types";

export function ReplayDebugger({ context }: { context: CopilotContext }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Replay Debugger" eyebrow="Execution-aware suggestions" />
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2">
          <button type="button" className="rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/10" aria-label="Previous replay event"><StepBack className="h-4 w-4" /></button>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-cyan-400" /></div>
          <button type="button" className="rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/10" aria-label="Next replay event"><StepForward className="h-4 w-4" /></button>
        </div>
        <p className="text-sm text-slate-400">Cursor aligned to workflow {context.workflowId}. Copilot suggestions include event ordering, retry state, approval pauses, and trace confidence.</p>
      </div>
    </ProductSurface>
  );
}
