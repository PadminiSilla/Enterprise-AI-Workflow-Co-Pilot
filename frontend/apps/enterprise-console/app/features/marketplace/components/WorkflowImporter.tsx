"use client";

import { Download, Rocket } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import { useDeployTemplate, useImportTemplate } from "../hooks/useMarketplace";

export function WorkflowImporter({ templateId }: { templateId: string }) {
  const importer = useImportTemplate();
  const deployer = useDeployTemplate();
  return (
    <ProductSurface>
      <SurfaceHeader title="Import and Deploy" eyebrow="Workflow builder integration" />
      <div className="grid gap-3 p-4">
        <button type="button" onClick={() => importer.mutate(templateId)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10">
          <Download className="h-4 w-4" /> Clone into builder
        </button>
        <button type="button" onClick={() => deployer.mutate(templateId)} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
          <Rocket className="h-4 w-4" /> One-click deployment
        </button>
      </div>
    </ProductSurface>
  );
}
