"use client";

import { Activity, Search } from "lucide-react";
import { useObservabilityStore } from "../../store/observability-store";

export function ObservabilityHeader({ title, description }: { title: string; description: string }) {
  const tenantId = useObservabilityStore((state) => state.tenantId);
  const setTenant = useObservabilityStore((state) => state.setTenant);
  const search = useObservabilityStore((state) => state.search);
  const setSearch = useObservabilityStore((state) => state.setSearch);
  const connectionState = useObservabilityStore((state) => state.connectionState);

  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/90 p-5 shadow-glow">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-sky-300">
            <Activity className="h-4 w-4" />
            {connectionState}
          </div>
          <h1 className="text-2xl font-semibold text-white">{title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-400">{description}</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
          <label className="flex min-w-0 items-center gap-3 rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-300">
            <Search className="h-4 w-4 text-slate-500" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search executions, events, correlation IDs"
              className="min-w-0 flex-1 bg-transparent text-slate-100 outline-none placeholder:text-slate-500"
            />
          </label>
          <select
            value={tenantId}
            onChange={(event) => setTenant(event.target.value)}
            className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none"
          >
            <option value="tenant-finance">Finance tenant</option>
            <option value="tenant-retail">Retail tenant</option>
            <option value="tenant-health">Health tenant</option>
          </select>
        </div>
      </div>
    </section>
  );
}
