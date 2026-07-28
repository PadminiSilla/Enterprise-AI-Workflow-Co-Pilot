"use client";

import { Filter } from "lucide-react";
import { useObservabilityStore } from "../../store/observability-store";

export function EventSearchPanel() {
  const search = useObservabilityStore((state) => state.search);
  const setSearch = useObservabilityStore((state) => state.setSearch);
  const selectCorrelation = useObservabilityStore((state) => state.selectCorrelation);

  return (
    <div className="rounded-lg border border-white/10 bg-slate-950/90 p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
        <Filter className="h-4 w-4" />
        Event search
      </h2>
      <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px]">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Type, source, execution, correlation ID"
          className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500"
        />
        <button type="button" onClick={() => selectCorrelation(search || undefined)} className="rounded-lg border border-sky-400/40 bg-sky-400/10 px-3 py-2 text-sm font-semibold text-sky-100 hover:bg-sky-400/20">
          Trace correlation
        </button>
      </div>
    </div>
  );
}
