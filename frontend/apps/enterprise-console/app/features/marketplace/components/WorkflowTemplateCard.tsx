"use client";

import Link from "next/link";
import { Download, Rocket, Star } from "lucide-react";
import { RiskBadge } from "../../../components/platform/PlatformPrimitives";
import { useDeployTemplate, useImportTemplate } from "../hooks/useMarketplace";
import type { MarketplaceTemplate } from "../types";

export function WorkflowTemplateCard({ template }: { template: MarketplaceTemplate }) {
  const importer = useImportTemplate();
  const deployer = useDeployTemplate();

  return (
    <article className="rounded-lg border border-white/10 bg-neutral-900/80 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-cyan-300">{template.category} / {template.visibility}</p>
          <Link href={`/marketplace/templates/${template.id}`} className="mt-2 block text-lg font-semibold text-white hover:text-cyan-200">{template.name}</Link>
        </div>
        <RiskBadge risk={template.governance} />
      </div>
      <p className="mt-3 min-h-12 text-sm text-slate-400">{template.description}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {template.tags.map((tag) => <span key={tag} className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300">{tag}</span>)}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-slate-400">
        <span className="rounded-lg bg-black/20 p-2"><Star className="mx-auto mb-1 h-4 w-4 text-amber-300" />{template.rating}</span>
        <span className="rounded-lg bg-black/20 p-2">{template.installs.toLocaleString()}<br />installs</span>
        <span className="rounded-lg bg-black/20 p-2">{template.version}<br />version</span>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" onClick={() => importer.mutate(template.id)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10">
          <Download className="h-4 w-4" /> Import
        </button>
        <button type="button" onClick={() => deployer.mutate(template.id)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
          <Rocket className="h-4 w-4" /> Deploy
        </button>
      </div>
    </article>
  );
}
