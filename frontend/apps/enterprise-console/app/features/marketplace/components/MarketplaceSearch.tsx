"use client";

import { Search } from "lucide-react";
import { useMarketplaceStore } from "../store/marketplace-store";

const categories = ["All", "IT Ops", "GRC", "Strategy", "Operations"];

export function MarketplaceSearch() {
  const query = useMarketplaceStore((state) => state.query);
  const category = useMarketplaceStore((state) => state.category);
  const kind = useMarketplaceStore((state) => state.kind);
  const visibility = useMarketplaceStore((state) => state.visibility);
  const setQuery = useMarketplaceStore((state) => state.setQuery);
  const setCategory = useMarketplaceStore((state) => state.setCategory);
  const setKind = useMarketplaceStore((state) => state.setKind);
  const setVisibility = useMarketplaceStore((state) => state.setVisibility);

  return (
    <section className="rounded-lg border border-white/10 bg-zinc-950/70 p-4">
      <div className="flex h-11 items-center gap-3 rounded-lg border border-white/10 bg-zinc-950 px-3">
        <Search className="h-4 w-4 text-slate-400" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none" placeholder="Search templates, agents, blueprints, dependencies, governance controls" />
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 rounded-lg border border-white/10 bg-neutral-900 px-3 text-sm text-slate-200 outline-none">
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)} className="h-10 rounded-lg border border-white/10 bg-neutral-900 px-3 text-sm text-slate-200 outline-none">
          <option value="all">All asset types</option>
          <option value="workflow">Workflows</option>
          <option value="agent">Agents</option>
          <option value="blueprint">Blueprints</option>
          <option value="strategy">Strategies</option>
        </select>
        <select value={visibility} onChange={(event) => setVisibility(event.target.value as typeof visibility)} className="h-10 rounded-lg border border-white/10 bg-neutral-900 px-3 text-sm text-slate-200 outline-none">
          <option value="all">All visibility</option>
          <option value="public">Public</option>
          <option value="enterprise">Enterprise</option>
          <option value="team">Team</option>
          <option value="private">Private</option>
        </select>
      </div>
    </section>
  );
}
