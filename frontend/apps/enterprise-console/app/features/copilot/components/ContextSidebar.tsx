import { ShieldCheck, Workflow, Zap } from "lucide-react";
import { ProductSurface, RiskBadge, SurfaceHeader } from "../../../components/platform/PlatformPrimitives";
import type { CopilotContext } from "../types";

export function ContextSidebar({ context }: { context: CopilotContext }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Context Sidebar" eyebrow="Tenant-aware" />
      <div className="space-y-3 p-4 text-sm text-slate-300">
        <div className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-cyan-300" /> {context.rbacProfile}</div>
        <div className="flex items-center gap-3"><Workflow className="h-4 w-4 text-emerald-300" /> {context.workflowId}</div>
        <div className="flex items-center gap-3"><Zap className="h-4 w-4 text-amber-300" /> {context.activeAgents.length} active agents</div>
        <div className="rounded-lg border border-white/10 bg-neutral-900 p-3">
          <p className="font-medium text-white">Live orchestration suggestions</p>
          <p className="mt-1 text-slate-400">Use replay state, traces, and event-bus correlation before approving runtime changes.</p>
        </div>
        {context.recommendations.slice(0, 2).map((recommendation) => (
          <div key={recommendation.id} className="rounded-lg border border-white/10 bg-neutral-900 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-white">{recommendation.title}</p>
              <RiskBadge risk={recommendation.severity} />
            </div>
            <p className="mt-1 text-slate-400">{recommendation.description}</p>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}
