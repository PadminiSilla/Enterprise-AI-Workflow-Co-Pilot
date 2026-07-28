"use client";

import { Activity, Bot, ServerCog } from "lucide-react";
import { ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import type { PlatformSnapshot } from "../../types/platform";

export function AgentManagementConsole({ snapshot }: { snapshot: PlatformSnapshot }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Agent Management Console" eyebrow="Registry, monitoring, routing" action={<ServerCog className="h-5 w-5 text-cyan-300" />} />
      <div className="grid gap-4 p-4 xl:grid-cols-3">
        {snapshot.agents.map((agent) => (
          <article key={agent.id} className="rounded-lg border border-white/10 bg-neutral-900/80 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-sm text-cyan-200"><Bot className="h-4 w-4" /> {agent.type}</div>
                <h3 className="mt-2 text-lg font-semibold text-white">{agent.name}</h3>
              </div>
              <span className={agent.status === "online" ? "rounded-md bg-emerald-400/10 px-2 py-1 text-xs text-emerald-200" : "rounded-md bg-amber-400/10 px-2 py-1 text-xs text-amber-200"}>{agent.status}</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-lg bg-black/20 p-2"><p className="text-white">{(agent.successRate * 100).toFixed(1)}%</p><p className="text-xs text-slate-500">success</p></div>
              <div className="rounded-lg bg-black/20 p-2"><p className="text-white">{agent.p95LatencyMs}ms</p><p className="text-xs text-slate-500">p95</p></div>
              <div className="rounded-lg bg-black/20 p-2"><p className="text-white">{agent.queueDepth}</p><p className="text-xs text-slate-500">queue</p></div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {agent.capabilities.map((capability) => <span key={capability} className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300">{capability}</span>)}
            </div>
            <button type="button" className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10">
              <Activity className="h-4 w-4" /> Open live monitor
            </button>
          </article>
        ))}
      </div>
    </ProductSurface>
  );
}
