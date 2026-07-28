"use client";

import { Bot, Download, Star } from "lucide-react";
import { RiskBadge } from "../../../components/platform/PlatformPrimitives";
import type { AgentPackage } from "../types";

export function AgentPackageCard({ agent }: { agent: AgentPackage }) {
  return (
    <article className="rounded-lg border border-white/10 bg-neutral-900/80 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm text-cyan-200"><Bot className="h-4 w-4" /> {agent.type}</div>
          <h3 className="mt-2 text-lg font-semibold text-white">{agent.name}</h3>
        </div>
        <RiskBadge risk={agent.governance} />
      </div>
      <p className="mt-3 text-sm text-slate-400">{agent.description}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs text-slate-400">
        <span className="rounded-lg bg-black/20 p-2"><Star className="mx-auto mb-1 h-4 w-4 text-amber-300" />{agent.rating.toFixed(1)}</span>
        <span className="rounded-lg bg-black/20 p-2">{agent.installs.toLocaleString()}<br />installs</span>
        <span className="rounded-lg bg-black/20 p-2">{agent.queueDepth}<br />queue</span>
      </div>
      <button type="button" className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
        <Download className="h-4 w-4" /> Install agent package
      </button>
    </article>
  );
}
