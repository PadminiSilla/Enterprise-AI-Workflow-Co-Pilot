import { GitBranch } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { TemplateDependency } from "../types";

export function DependencyVisualizer({ dependencies }: { dependencies: TemplateDependency[] }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Dependency Graph" eyebrow="Runtime requirements" action={<GitBranch className="h-5 w-5 text-cyan-300" />} />
      <div className="grid gap-3 p-4">
        {dependencies.map((dependency, index) => (
          <div key={dependency.id} className="grid grid-cols-[32px_1fr_auto] items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-300/30 bg-cyan-300/10 text-xs text-cyan-100">{index + 1}</div>
            <div className="rounded-lg border border-white/10 bg-neutral-900 p-3">
              <p className="font-medium text-white">{dependency.name}</p>
              <p className="text-xs text-slate-400">{dependency.type}</p>
            </div>
            <span className={dependency.required ? "rounded-md bg-rose-400/10 px-2 py-1 text-xs text-rose-200" : "rounded-md bg-slate-400/10 px-2 py-1 text-xs text-slate-300"}>{dependency.required ? "required" : "optional"}</span>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}
