"use client";

import { useMemo, useState } from "react";
import { BrainCircuit } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { SemanticSearchBar } from "./SemanticSearchBar";
import type { CopilotContext } from "../types";

export function MemorySearchPanel({ context }: { context: CopilotContext }) {
  const [query, setQuery] = useState("approval policy");
  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return context.memories;
    return context.memories.filter((memory) => [memory.title, memory.summary, memory.entities.join(" ")].join(" ").toLowerCase().includes(normalized));
  }, [context.memories, query]);

  return (
    <ProductSurface>
      <SurfaceHeader title="Memory Search Panel" eyebrow="Semantic retrieval" action={<BrainCircuit className="h-5 w-5 text-cyan-300" />} />
      <div className="space-y-3 p-4">
        <SemanticSearchBar value={query} onChange={setQuery} />
        {results.map((memory) => (
          <article key={memory.id} className="rounded-lg border border-white/10 bg-neutral-900/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-white">{memory.title}</h3>
                <p className="mt-1 text-sm text-slate-400">{memory.summary}</p>
              </div>
              <span className="rounded-md bg-emerald-400/10 px-2 py-1 text-xs text-emerald-200">{Math.round(memory.semanticScore * 100)}%</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {memory.entities.map((entity) => <span key={entity} className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300">{entity}</span>)}
            </div>
          </article>
        ))}
      </div>
    </ProductSurface>
  );
}
