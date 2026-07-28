"use client";

import { Search } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import type { PlatformSnapshot } from "../../types/platform";

export function MemorySearch({ snapshot }: { snapshot: PlatformSnapshot }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Memory Search" eyebrow="Semantic knowledge graph" />
      <div className="space-y-4 p-4">
        <div className="flex h-11 items-center gap-3 rounded-lg border border-white/10 bg-zinc-950 px-3">
          <Search className="h-4 w-4 text-slate-400" />
          <input className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none" placeholder="Search policies, prior executions, decisions, entities" />
        </div>
        <div className="grid gap-3">
          {snapshot.memories.map((memory) => (
            <article key={memory.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-white">{memory.title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{memory.summary}</p>
                </div>
                <span className="rounded-md bg-emerald-400/10 px-2 py-1 text-xs text-emerald-200">{Math.round(memory.semanticScore * 100)}% match</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {memory.entities.map((entity) => <span key={entity} className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300">{entity}</span>)}
              </div>
            </article>
          ))}
        </div>
      </div>
    </ProductSurface>
  );
}
