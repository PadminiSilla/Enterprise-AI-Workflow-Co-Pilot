"use client";

import { ShieldAlert } from "lucide-react";
import { ProductSurface, RiskBadge, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import type { PlatformSnapshot } from "../../types/platform";

export function GovernanceDashboard({ snapshot }: { snapshot: PlatformSnapshot }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <ProductSurface>
        <SurfaceHeader title="Governance Dashboard" eyebrow="RBAC, policy, audit" />
        <div className="divide-y divide-white/10">
          {snapshot.governance.map((signal) => (
            <div key={signal.id} className="grid gap-4 p-4 md:grid-cols-[1fr_130px_130px_100px] md:items-center">
              <div>
                <p className="font-medium text-white">{signal.title}</p>
                <p className="mt-1 text-sm capitalize text-slate-400">{signal.domain} control / {signal.owner}</p>
              </div>
              <RiskBadge risk={signal.severity} />
              <span className="text-sm text-slate-300">{signal.openFindings} findings</span>
              <span className={signal.trend <= 0 ? "text-sm text-emerald-300" : "text-sm text-amber-300"}>{signal.trend <= 0 ? "Improving" : "Rising"}</span>
            </div>
          ))}
        </div>
      </ProductSurface>

      <ProductSurface>
        <SurfaceHeader title="Policy posture" eyebrow="Tenant-aware" action={<ShieldAlert className="h-5 w-5 text-amber-300" />} />
        <div className="space-y-3 p-4 text-sm text-slate-300">
          <p>RBAC filters are active for builder actions, approval gates, agent registry access, and memory retrieval.</p>
          <div className="rounded-lg border border-white/10 bg-neutral-900 p-3">
            <p className="font-medium text-white">Next review</p>
            <p className="mt-1 text-slate-400">Privileged workflow execution controls need evidence refresh.</p>
          </div>
        </div>
      </ProductSurface>
    </div>
  );
}
