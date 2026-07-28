"use client";

import { CreditCard, DollarSign, Gauge, ReceiptText, ShieldCheck } from "lucide-react";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import { MetricTile, ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";

export function BillingDashboard() {
  const { data: platform } = usePlatformSnapshot();
  const costToday = platform?.workflows.costToday ?? 0;
  const projectedMonthly = costToday * 30;
  const activeRuns = platform?.workflows.activeRuns ?? 0;

  return (
    <div className="page-grid">
      <section className="rounded-3xl border border-cyan-300/15 bg-slate-950/70 p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-cyan-300">Billing</p>
        <h1 className="mt-2 text-2xl font-semibold text-white">Enterprise Usage and Cost Controls</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">
          Cost posture, workflow spend, usage guardrails, and governance-ready billing signals from the platform context.
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        <MetricTile label="Spend today" value={`$${Math.round(costToday).toLocaleString()}`} detail="Workflow execution" />
        <MetricTile label="Projected monthly" value={`$${Math.round(projectedMonthly).toLocaleString()}`} detail="Current run rate" />
        <MetricTile label="Active runs" value={`${activeRuns}`} detail="Billable workflow activity" />
        <MetricTile label="Success rate" value={`${Math.round((platform?.workflows.successRate ?? 0) * 1000) / 10}%`} detail="Waste prevention signal" />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ProductSurface>
          <SurfaceHeader title="Cost Allocation" eyebrow="Workspace billing" />
          <div className="divide-y divide-white/10">
            {(platform?.agents ?? []).map((agent) => (
              <div key={agent.id} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_120px_120px]">
                <div>
                  <p className="font-medium text-white">{agent.name}</p>
                  <p className="text-sm text-slate-400">{agent.type} / {agent.capabilities.join(", ")}</p>
                </div>
                <p className="text-sm text-slate-300">${agent.costPerRun.toFixed(2)} / run</p>
                <p className="text-sm text-cyan-200">{agent.queueDepth} queued</p>
              </div>
            ))}
          </div>
        </ProductSurface>

        <ProductSurface>
          <SurfaceHeader title="Billing Guardrails" eyebrow="Enterprise controls" />
          <div className="grid gap-3 p-4">
            {[
              { icon: DollarSign, title: "Spend anomaly detection", detail: "Alert when daily workflow cost exceeds forecast by 15%." },
              { icon: Gauge, title: "Latency-to-cost optimization", detail: "Route high-volume steps to lower-cost agents when SLOs allow." },
              { icon: ShieldCheck, title: "Approval thresholds", detail: "Require approval for workflows projected above monthly budget." },
              { icon: ReceiptText, title: "Audit-ready exports", detail: "Attach workflow, tenant, and execution IDs to usage exports." }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                  <div className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-cyan-200" />
                    <p className="font-medium text-white">{item.title}</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">{item.detail}</p>
                </div>
              );
            })}
          </div>
        </ProductSurface>
      </div>

      <ProductSurface>
        <SurfaceHeader title="Plan and Invoice Readiness" eyebrow="Finance operations" />
        <div className="grid gap-4 p-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-neutral-900/70 p-4">
            <CreditCard className="h-5 w-5 text-cyan-200" />
            <p className="mt-3 font-medium text-white">Regulated Enterprise</p>
            <p className="mt-1 text-sm text-slate-400">Tenant plan: {platform?.tenant.plan ?? "regulated"}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-neutral-900/70 p-4">
            <ReceiptText className="h-5 w-5 text-cyan-200" />
            <p className="mt-3 font-medium text-white">Invoice attribution</p>
            <p className="mt-1 text-sm text-slate-400">Tenant: {platform?.tenant.id ?? "tenant-acme"}</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-neutral-900/70 p-4">
            <ShieldCheck className="h-5 w-5 text-cyan-200" />
            <p className="mt-3 font-medium text-white">Governance status</p>
            <p className="mt-1 text-sm text-slate-400">Policy findings: {platform?.governance.reduce((total, item) => total + item.openFindings, 0) ?? 0}</p>
          </div>
        </div>
      </ProductSurface>
    </div>
  );
}
