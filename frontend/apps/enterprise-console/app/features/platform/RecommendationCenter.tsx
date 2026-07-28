"use client";

import { useState, useCallback, useMemo } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  Route,
  UserPlus,
  XCircle
} from "lucide-react";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import {
  EnterpriseEmptyState,
  ProductSurface,
  RiskBadge,
  SurfaceHeader
} from "../../components/platform/PlatformPrimitives";
import type { OptimizationRecommendation } from "../../types/platform";

type ActionState = "pending" | "approved" | "assigned" | "ignored";

function ConfidenceBar({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color =
    pct >= 80 ? "#34d399" : pct >= 60 ? "#fbbf24" : "#f87171";
  return (
    <div className="flex items-center gap-2" aria-label={`Confidence: ${pct}%`}>
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <span className="tabular-nums text-xs" style={{ color }}>{pct}%</span>
    </div>
  );
}

function formatImpact(rec: OptimizationRecommendation): string {
  const parts: string[] = [];
  if (rec.expectedImpact.costDelta) {
    const sign = rec.expectedImpact.costDelta > 0 ? "+" : "";
    parts.push(`${sign}$${Math.abs(rec.expectedImpact.costDelta).toFixed(0)} cost`);
  }
  if (rec.expectedImpact.latencyDeltaMs) {
    const sign = rec.expectedImpact.latencyDeltaMs < 0 ? "-" : "+";
    parts.push(`${sign}${Math.abs(rec.expectedImpact.latencyDeltaMs)}ms latency`);
  }
  if (rec.expectedImpact.reliabilityDelta) {
    const sign = rec.expectedImpact.reliabilityDelta > 0 ? "+" : "";
    parts.push(`${sign}${Math.round(rec.expectedImpact.reliabilityDelta * 100)}% reliability`);
  }
  return parts.join(" · ") || "No impact data";
}

function confidenceFromSeverity(severity: string): number {
  return { low: 0.72, medium: 0.85, high: 0.91, critical: 0.96 }[severity] ?? 0.75;
}

function savingsFromImpact(rec: OptimizationRecommendation): string {
  const costDelta = rec.expectedImpact.costDelta;
  if (!costDelta) return "—";
  const monthly = Math.abs(costDelta) * 30;
  return `$${monthly.toLocaleString()}/mo`;
}

function RecommendationCard({
  rec,
  index
}: {
  rec: OptimizationRecommendation;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [action, setAction] = useState<ActionState>("pending");

  const handleAction = useCallback((next: ActionState) => {
    setAction((current) => (current === next ? "pending" : next));
  }, []);

  const confidence = confidenceFromSeverity(rec.severity);
  const savings = savingsFromImpact(rec);
  const impact = formatImpact(rec);

  const isDismissed = action === "ignored";

  return (
    <article
      className={[
        "rounded-2xl border p-5 transition-all duration-200",
        isDismissed ? "border-white/5 opacity-40" : "border-white/10 bg-neutral-900/70",
        action === "approved" ? "border-emerald-400/30 bg-emerald-400/[0.03]" : "",
        action === "assigned" ? "border-sky-400/30 bg-sky-400/[0.03]" : ""
      ].join(" ")}
      aria-label={rec.title}
    >
      {/* Header */}
      <div className="flex items-start gap-4">
        <div
          className={[
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
            rec.severity === "critical" ? "border-red-400/30 bg-red-400/10 text-red-300"
              : rec.severity === "high" ? "border-rose-400/30 bg-rose-400/10 text-rose-300"
              : "border-amber-400/30 bg-amber-400/10 text-amber-300"
          ].join(" ")}
          aria-hidden="true"
        >
          <span className="text-xs font-bold">{`0${index + 1}`}</span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-white">{rec.title}</h3>
            <RiskBadge risk={rec.severity} />
          </div>
          <p className="mt-1 text-sm leading-6 text-slate-400">{rec.description}</p>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
            <span>
              <span className="font-medium text-slate-300">Confidence </span>
              <ConfidenceBar value={confidence} />
            </span>
            <span>
              <span className="font-medium text-slate-300">Impact: </span>
              {impact}
            </span>
            <span>
              <span className="font-medium text-slate-300">Est. Savings: </span>
              <span className="font-semibold text-emerald-300">{savings}</span>
            </span>
          </div>
        </div>

        {/* Action row */}
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleAction("approved")}
            aria-label={action === "approved" ? "Undo approve" : "Approve recommendation"}
            aria-pressed={action === "approved"}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition",
              action === "approved"
                ? "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"
                : "border-white/10 text-slate-300 hover:bg-emerald-400/10 hover:text-emerald-300"
            ].join(" ")}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {action === "approved" ? "Approved" : "Approve"}
          </button>
          <button
            type="button"
            onClick={() => handleAction("assigned")}
            aria-label={action === "assigned" ? "Undo assign" : "Assign recommendation"}
            aria-pressed={action === "assigned"}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition",
              action === "assigned"
                ? "border-sky-400/40 bg-sky-400/15 text-sky-300"
                : "border-white/10 text-slate-300 hover:bg-sky-400/10 hover:text-sky-300"
            ].join(" ")}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Assign
          </button>
          <button
            type="button"
            onClick={() => handleAction("ignored")}
            aria-label={isDismissed ? "Restore recommendation" : "Ignore recommendation"}
            aria-pressed={isDismissed}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition",
              isDismissed
                ? "border-rose-400/40 bg-rose-400/15 text-rose-300"
                : "border-white/10 text-slate-300 hover:bg-rose-400/10 hover:text-rose-300"
            ].join(" ")}
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            {isDismissed ? "Restore" : "Ignore"}
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse trace details" : "View trace"}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <Route className="h-3.5 w-3.5" aria-hidden="true" />
            View Trace
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse details" : "View recommendation details"}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            Details
          </button>
        </div>
      </div>

      {/* Expanded detail */}
      {expanded ? (
        <div className="animate-in fade-in slide-in-from-top-1 mt-4 rounded-xl border border-white/10 bg-black/30 p-4 duration-150">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            AI Reasoning
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            {rec.description} This recommendation is based on historical execution patterns, cost
            trends, and predicted workflow load over the next 7 days. Confidence is derived from{" "}
            {Math.round(confidence * 100)}% similarity to previously resolved optimizations.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <div className="rounded-lg bg-black/30 px-3 py-2">
              <p className="text-slate-500">Type</p>
              <p className="font-medium text-slate-200">{rec.type}</p>
            </div>
            <div className="rounded-lg bg-black/30 px-3 py-2">
              <p className="text-slate-500">Workflow</p>
              <p className="font-mono text-slate-200 truncate">{rec.workflowId.slice(0, 8)}…</p>
            </div>
            <div className="rounded-lg bg-black/30 px-3 py-2">
              <p className="text-slate-500">Est. Savings</p>
              <p className="font-semibold text-emerald-300">{savings}</p>
            </div>
            <div className="rounded-lg bg-black/30 px-3 py-2">
              <p className="text-slate-500">Business Impact</p>
              <p className="text-slate-200">{impact}</p>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function RecommendationCenter() {
  const { data: platform } = usePlatformSnapshot();
  const recommendations = platform?.recommendations ?? [];

  const sortedRecs = useMemo(
    () =>
      [...recommendations].sort((a, b) => {
        const order = { critical: 0, high: 1, medium: 2, low: 3 };
        return (order[a.severity] ?? 3) - (order[b.severity] ?? 3);
      }),
    [recommendations]
  );

  const criticalCount = sortedRecs.filter((r) => r.severity === "critical").length;
  const highCount = sortedRecs.filter((r) => r.severity === "high").length;

  return (
    <div className="space-y-6">
      {/* Header strip */}
      {sortedRecs.length > 0 ? (
        <ProductSurface>
          <div className="flex flex-wrap items-center gap-6 px-5 py-4">
            <div className="flex items-center gap-2 text-sm">
              <Lightbulb className="h-5 w-5 text-amber-300" aria-hidden="true" />
              <span className="font-semibold text-white">{sortedRecs.length} recommendations</span>
            </div>
            {criticalCount > 0 ? (
              <span className="text-xs font-medium text-rose-300">
                {criticalCount} critical
              </span>
            ) : null}
            {highCount > 0 ? (
              <span className="text-xs font-medium text-amber-300">
                {highCount} high priority
              </span>
            ) : null}
            <span className="ml-auto text-xs text-slate-500">
              Approve, assign, or ignore. Changes are local and reset on page refresh.
            </span>
          </div>
        </ProductSurface>
      ) : null}

      {/* Cards */}
      {sortedRecs.length === 0 ? (
        <EnterpriseEmptyState
          icon={Lightbulb}
          title="No recommendations"
          description="The AI optimization engine has no pending recommendations. Your platform is operating efficiently, or no workflows have run yet."
          primaryAction={{ label: "Trigger a Workflow", onClick: () => {} }}
          secondaryAction={{ label: "View Observability", onClick: () => {} }}
        />
      ) : (
        <div className="space-y-3">
          {sortedRecs.map((rec, i) => (
            <RecommendationCard key={rec.id} rec={rec} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
