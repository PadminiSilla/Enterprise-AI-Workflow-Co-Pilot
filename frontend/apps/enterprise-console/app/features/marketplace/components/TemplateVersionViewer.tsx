import { GitCompare } from "lucide-react";
import { ProductSurface, RiskBadge, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { TemplateVersion } from "../types";

export function TemplateVersionViewer({ versions }: { versions: TemplateVersion[] }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Template Versions" eyebrow="Version comparison" action={<GitCompare className="h-5 w-5 text-cyan-300" />} />
      <div className="divide-y divide-white/10">
        {versions.map((version) => (
          <article key={version.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-white">{version.version}</p>
                <p className="mt-1 text-sm text-slate-400">{version.changelog}</p>
              </div>
              <RiskBadge risk={version.governance} />
            </div>
            <p className="mt-2 text-xs text-slate-500">{version.createdAt} / {version.author} / runtime {version.runtimeCompatibility}</p>
          </article>
        ))}
      </div>
    </ProductSurface>
  );
}
