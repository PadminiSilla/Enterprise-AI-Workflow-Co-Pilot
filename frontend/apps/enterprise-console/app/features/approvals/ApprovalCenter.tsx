"use client";

import { Check, X } from "lucide-react";
import { ProductSurface, RiskBadge, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import { useApprovalAction } from "../../hooks/usePlatformQueries";
import type { PlatformSnapshot } from "../../types/platform";

export function ApprovalCenter({ snapshot }: { snapshot: PlatformSnapshot }) {
  const approval = useApprovalAction();

  return (
    <ProductSurface>
      <SurfaceHeader title="Approval Center" eyebrow="Human-in-the-loop controls" />
      <div className="divide-y divide-white/10">
        {snapshot.approvals.map((item) => (
          <div key={item.id} className="grid gap-4 p-4 lg:grid-cols-[1fr_140px_160px_190px] lg:items-center">
            <div>
              <p className="font-medium text-white">{item.title}</p>
              <p className="mt-1 text-sm text-slate-400">{item.requester} / {item.policy}</p>
            </div>
            <RiskBadge risk={item.risk} />
            <span className="text-sm text-slate-300">{new Date(item.dueAt).toLocaleString()}</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => approval.mutate({ id: item.id, approved: true })} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-3 text-sm font-semibold text-slate-950 hover:bg-emerald-300">
                <Check className="h-4 w-4" /> Approve
              </button>
              <button type="button" onClick={() => approval.mutate({ id: item.id, approved: false })} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10">
                <X className="h-4 w-4" /> Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}
