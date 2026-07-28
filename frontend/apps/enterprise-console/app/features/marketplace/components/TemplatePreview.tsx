import { Star } from "lucide-react";
import { ProductSurface, RiskBadge, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { MarketplaceTemplate } from "../types";

export function TemplatePreview({ template }: { template: MarketplaceTemplate }) {
  return (
    <ProductSurface>
      <SurfaceHeader title={template.name} eyebrow={`${template.category} / ${template.kind}`} action={<RiskBadge risk={template.governance} />} />
      <div className="space-y-4 p-4">
        <p className="text-sm leading-6 text-slate-300">{template.description}</p>
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg bg-neutral-900 p-3"><p className="text-lg font-semibold text-white">{template.version}</p><p className="text-xs text-slate-400">version</p></div>
          <div className="rounded-lg bg-neutral-900 p-3"><p className="text-lg font-semibold text-white">{template.installs.toLocaleString()}</p><p className="text-xs text-slate-400">installs</p></div>
          <div className="rounded-lg bg-neutral-900 p-3"><p className="inline-flex items-center gap-1 text-lg font-semibold text-white"><Star className="h-4 w-4 text-amber-300" /> {template.rating}</p><p className="text-xs text-slate-400">rating</p></div>
          <div className="rounded-lg bg-neutral-900 p-3"><p className="text-lg font-semibold text-white">{template.visibility}</p><p className="text-xs text-slate-400">visibility</p></div>
        </div>
      </div>
    </ProductSurface>
  );
}
