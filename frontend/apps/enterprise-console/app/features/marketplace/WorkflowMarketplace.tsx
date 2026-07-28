"use client";

import Link from "next/link";
import { Bot, GitBranch, PackagePlus, ShieldCheck } from "lucide-react";
import { EmptyState, MetricTile, ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import { AgentPackageCard } from "./components/AgentPackageCard";
import { MarketplaceRecommendations } from "./components/MarketplaceRecommendations";
import { MarketplaceSearch } from "./components/MarketplaceSearch";
import { WorkflowTemplateCard } from "./components/WorkflowTemplateCard";
import { useMarketplaceSnapshot } from "./hooks/useMarketplace";
import { useMarketplaceStore } from "./store/marketplace-store";
import type { PlatformSnapshot } from "../../types/platform";

export function WorkflowMarketplace({ snapshot: _snapshot }: { snapshot?: PlatformSnapshot }) {
  const { data, isLoading } = useMarketplaceSnapshot();
  const query = useMarketplaceStore((state) => state.query).trim().toLowerCase();
  const category = useMarketplaceStore((state) => state.category);
  const kind = useMarketplaceStore((state) => state.kind);
  const visibility = useMarketplaceStore((state) => state.visibility);

  if (isLoading || !data) return <EmptyState title="Loading marketplace" detail="Preparing workflow templates, agent packages, recommendations, and enterprise governance metadata." />;

  const templates = data.templates.filter((template) => {
    const matchesQuery = !query || [template.name, template.description, template.tags.join(" "), template.dependencies.map((item) => item.name).join(" ")].join(" ").toLowerCase().includes(query);
    const matchesCategory = category === "All" || template.category === category;
    const matchesKind = kind === "all" || template.kind === kind;
    const matchesVisibility = visibility === "all" || template.visibility === visibility;
    return matchesQuery && matchesCategory && matchesKind && matchesVisibility;
  });

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-white/10 bg-zinc-950/70 p-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-300">Enterprise Marketplace</p>
            <h1 className="mt-1 text-2xl font-semibold text-white">Workflow Distribution Hub</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-400">Reusable workflow templates, agent packages, orchestration blueprints, dependency graphs, publishing workflows, and one-click deployment for tenant-aware teams.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/marketplace/publish" className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300"><PackagePlus className="h-4 w-4" /> Publish</Link>
            <Link href="/marketplace/my-assets" className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-200 hover:bg-white/10"><ShieldCheck className="h-4 w-4" /> My assets</Link>
          </div>
        </div>
        <nav className="mt-4 flex gap-2 overflow-x-auto">
          {[
            ["/marketplace", "Overview"],
            ["/marketplace/workflows", "Workflows"],
            ["/marketplace/agents", "Agents"],
            ["/marketplace/publish", "Publish"],
            ["/marketplace/my-assets", "My assets"]
          ].map(([href, label]) => <Link key={href} href={href} className="inline-flex h-10 shrink-0 items-center rounded-lg border border-white/10 px-3 text-sm text-slate-300 hover:bg-white/10">{label}</Link>)}
        </nav>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        <MetricTile label="Templates" value={String(data.templates.length)} detail="Workflow assets" />
        <MetricTile label="Agent packages" value={String(data.agents.length)} detail="Registry-ready" />
        <MetricTile label="Private assets" value={String(data.myAssets.length)} detail="Tenant scoped" />
        <MetricTile label="Collections" value={String(data.collections.length)} detail="Curated sets" />
      </div>

      <MarketplaceSearch />

      <ProductSurface>
        <SurfaceHeader title="Featured Collections" eyebrow="Reusable enterprise sets" />
        <div className="grid gap-4 p-4 lg:grid-cols-2">
          {data.collections.map((collection) => (
            <article key={collection.id} className="rounded-lg border border-white/10 bg-neutral-900/80 p-4">
              <h3 className="text-lg font-semibold text-white">{collection.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{collection.description}</p>
              <p className="mt-4 text-xs uppercase tracking-[0.16em] text-cyan-300">{collection.audience}</p>
            </article>
          ))}
        </div>
      </ProductSurface>

      <ProductSurface>
        <SurfaceHeader title="Workflow Templates" eyebrow="Search, clone, deploy" action={<GitBranch className="h-5 w-5 text-cyan-300" />} />
        <div className="grid gap-4 p-4 xl:grid-cols-3">
          {templates.map((template) => <WorkflowTemplateCard key={template.id} template={template} />)}
        </div>
      </ProductSurface>

      <ProductSurface>
        <SurfaceHeader title="Agent Marketplace" eyebrow="Reusable AI packages" action={<Bot className="h-5 w-5 text-cyan-300" />} />
        <div className="grid gap-4 p-4 xl:grid-cols-3">
          {data.agents.map((agent) => <AgentPackageCard key={agent.packageId} agent={agent} />)}
        </div>
      </ProductSurface>

      <MarketplaceRecommendations templates={data.recommendations} />
    </div>
  );
}
