"use client";

import { GitBranch, WandSparkles } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { useGenerateWorkflow } from "../../../hooks/usePlatformQueries";
import { useCopilotStore } from "../store/copilot-store";

export function WorkflowGenerator() {
  const input = useCopilotStore((state) => state.input);
  const generate = useGenerateWorkflow();

  return (
    <ProductSurface>
      <SurfaceHeader title="Workflow Generator" eyebrow="Natural language to graph" action={<GitBranch className="h-5 w-5 text-cyan-300" />} />
      <div className="space-y-3 p-4">
        <p className="text-sm text-slate-400">Generate executable workflow drafts with memory retrieval, approval gates, event publishing, and runtime observability.</p>
        <button type="button" onClick={() => generate.mutate(input)} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
          <WandSparkles className="h-4 w-4" /> Generate from current prompt
        </button>
        {generate.data ? <p className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-200">{generate.data.summary}</p> : null}
      </div>
    </ProductSurface>
  );
}
