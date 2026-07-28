"use client";

import { UploadCloud } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { usePublishTemplate } from "../hooks/useMarketplace";
import { useMarketplaceStore } from "../store/marketplace-store";

export function PublishingWizard() {
  const draft = useMarketplaceStore((state) => state.publishingDraft);
  const updateDraft = useMarketplaceStore((state) => state.updateDraft);
  const publish = usePublishTemplate();

  return (
    <ProductSurface>
      <SurfaceHeader title="Publishing Wizard" eyebrow="Enterprise distribution" action={<UploadCloud className="h-5 w-5 text-cyan-300" />} />
      <div className="grid gap-4 p-4">
        <label className="grid gap-2 text-sm text-slate-300">Name<input value={draft.name} onChange={(event) => updateDraft({ name: event.target.value })} className="h-10 rounded-lg border border-white/10 bg-zinc-950 px-3 text-white outline-none" /></label>
        <label className="grid gap-2 text-sm text-slate-300">Description<textarea value={draft.description} onChange={(event) => updateDraft({ description: event.target.value })} className="min-h-28 rounded-lg border border-white/10 bg-zinc-950 p-3 text-white outline-none" /></label>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="grid gap-2 text-sm text-slate-300">Category<input value={draft.category} onChange={(event) => updateDraft({ category: event.target.value })} className="h-10 rounded-lg border border-white/10 bg-zinc-950 px-3 text-white outline-none" /></label>
          <label className="grid gap-2 text-sm text-slate-300">Visibility<select value={draft.visibility} onChange={(event) => updateDraft({ visibility: event.target.value as typeof draft.visibility })} className="h-10 rounded-lg border border-white/10 bg-zinc-950 px-3 text-white outline-none"><option value="enterprise">Enterprise</option><option value="team">Team</option><option value="private">Private</option><option value="public">Public</option></select></label>
          <label className="grid gap-2 text-sm text-slate-300">Governance<select value={draft.governance} onChange={(event) => updateDraft({ governance: event.target.value as typeof draft.governance })} className="h-10 rounded-lg border border-white/10 bg-zinc-950 px-3 text-white outline-none"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
        </div>
        <button type="button" onClick={() => publish.mutate(draft)} className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300 sm:w-auto">
          <UploadCloud className="h-4 w-4" /> Publish template
        </button>
      </div>
    </ProductSurface>
  );
}
