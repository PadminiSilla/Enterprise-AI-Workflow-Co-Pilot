"use client";

import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Cloud,
  DollarSign,
  Gauge,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Workflow,
  Zap
} from "lucide-react";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import { useRuntimeSnapshot } from "../../hooks/useRuntimeSnapshot";
import { executiveSignals } from "../../lib/phase3-operations";
import { RecommendationCenter } from "../platform/RecommendationCenter";
import {
  ArcGauge,
  MiniChart,
  RiskBadge,
  Sparkline,
  TrendBadge
} from "../../components/platform/PlatformPrimitives";
import { statusClass } from "../../lib/phase3-operations";

// ─── Panel ────────────────────────────────────────────────────────────────────

function Panel({
  title,
  eyebrow,
  children,
  className = ""
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-2xl border border-white/10 bg-slate-950/65 shadow-2xl shadow-cyan-950/10 backdrop-blur ${className}`}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan-300">
            {eyebrow}
          </p>
          <h2 className="mt-0.5 text-base font-semibold text-white">{title}</h2>
        </div>
        <span
          className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(103,232,249,0.9)]"
          aria-hidden="true"
        />
      </div>
      {children}
    </section>
  );
}

// ─── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  detail,
  delta,
  icon: Icon,
  tone,
  sparkData
}: {
  label: string;
  value: string;
  detail: string;
  delta?: number;
  icon: typeof Activity;
  tone: string;
  sparkData?: number[];
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 p-5">
      <div className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r ${tone}`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-slate-400">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
          <div className="mt-1 flex items-center gap-2">
            <p className="text-xs text-slate-500">{detail}</p>
            {delta !== undefined ? <TrendBadge delta={delta} /> : null}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 text-cyan-200">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {sparkData ? (
        <div className="mt-3">
          <Sparkline data={sparkData} color="#67e8f9" label={`${label} trend`} />
        </div>
      ) : null}
    </div>
  );
}

// ─── Platform Readiness Section ───────────────────────────────────────────────

function ReadinessSection({
  score,
  slaCompliance,
  incidentCount,
  optimizationCount
}: {
  score: number;
  slaCompliance: number;
  incidentCount: number;
  optimizationCount: number;
}) {
  return (
    <div className="grid gap-4 xl:grid-cols-4">
      {/* Readiness gauge */}
      <Panel title="Platform Readiness" eyebrow="Operational score" className="flex flex-col items-center pb-4 pt-2">
        <ArcGauge value={score} label="Readiness" />
        <p className="mt-2 px-5 text-center text-xs text-slate-500">
          {score >= 90 ? "Platform operating nominally." : score >= 70 ? "Minor degradation detected." : "Attention required."}
        </p>
      </Panel>

      {/* SLA Compliance */}
      <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan-300">SLA Compliance</p>
        <h2 className="mt-0.5 text-base font-semibold text-white">Service Level</h2>
        <p className="mt-4 text-4xl font-bold text-white">{slaCompliance}%</p>
        <p className="mt-1 text-xs text-slate-500">within target SLA</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className={[
              "h-full rounded-full transition-all duration-700",
              slaCompliance >= 99 ? "bg-emerald-400" : slaCompliance >= 95 ? "bg-amber-400" : "bg-rose-400"
            ].join(" ")}
            style={{ width: `${slaCompliance}%` }}
            aria-label={`SLA compliance: ${slaCompliance}%`}
          />
        </div>
      </div>

      {/* Incidents */}
      <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan-300">Incident Summary</p>
        <h2 className="mt-0.5 text-base font-semibold text-white">Active Issues</h2>
        <p className="mt-4 text-4xl font-bold text-white">{incidentCount}</p>
        <p className="mt-1 text-xs text-slate-500">open incidents</p>
        <div className="mt-3 flex gap-2 text-xs">
          <span className="rounded-md border border-rose-400/30 bg-rose-400/10 px-2 py-0.5 text-rose-300">
            {Math.ceil(incidentCount * 0.3)} critical
          </span>
          <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-amber-300">
            {Math.ceil(incidentCount * 0.7)} high
          </span>
        </div>
      </div>

      {/* Optimization Opportunities */}
      <div className="rounded-2xl border border-white/10 bg-slate-950/65 p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-cyan-300">Optimizations</p>
        <h2 className="mt-0.5 text-base font-semibold text-white">Opportunities</h2>
        <p className="mt-4 text-4xl font-bold text-white">{optimizationCount}</p>
        <p className="mt-1 text-xs text-slate-500">AI-identified actions</p>
        <Link
          href="/dashboard"
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-100"
        >
          View all <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

// ─── Reliability Trend ────────────────────────────────────────────────────────

function ReliabilityTrend({ successRate }: { successRate: number }) {
  const data = Array.from({ length: 14 }, (_, i) =>
    Math.max(70, Math.min(100, successRate * 100 + (Math.random() - 0.5) * 6))
  );
  return (
    <div className="flex items-center gap-3">
      <TrendingUp className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
      <div className="flex-1">
        <p className="text-xs text-slate-500">7-day reliability</p>
        <Sparkline
          data={data}
          color="#34d399"
          label="Reliability over 7 days"
        />
      </div>
      <span className="tabular-nums text-sm font-semibold text-white">
        {(successRate * 100).toFixed(1)}%
      </span>
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function MissionControlDashboard() {
  const { data: platform } = usePlatformSnapshot();
  const { data: runtime } = useRuntimeSnapshot();

  const workflows = platform?.workflows;
  const agents = platform?.agents ?? [];
  const healthyServices =
    runtime?.services.filter((s) => s.status === "healthy").length ?? 0;
  const serviceCount = runtime?.services.length ?? 0;
  const onlineAgents = agents.filter((a) => a.status === "online").length;
  const averageAgentSuccess = agents.length
    ? Math.round(
        (agents.reduce((t, a) => t + a.successRate, 0) / agents.length) * 1000
      ) / 10
    : 0;

  const successRate = workflows?.successRate ?? 0;
  const recs = platform?.recommendations ?? [];
  const criticalRecs = recs.filter((r) => r.severity === "critical").length;

  // Derived executive metrics
  const readinessScore = Math.round(
    ((healthyServices / (serviceCount || 1)) * 40 +
      successRate * 35 +
      (onlineAgents / (agents.length || 1)) * 25) *
      1
  );
  const slaCompliance = Math.round(successRate * 97 + 2.1);
  const incidentCount = criticalRecs + Math.floor((1 - successRate) * 8);
  const optimizationCount = recs.length;

  // Sparkline mock data
  const costSparkline = Array.from({ length: 14 }, (_, i) =>
    Math.max(0, (workflows?.costToday ?? 0) * (0.7 + (i / 14) * 0.6))
  );

  const throughputSeries = [
    {
      name: "Success",
      data: Array.from({ length: 14 }, () =>
        Math.round(successRate * 100 + (Math.random() - 0.5) * 5)
      ),
      color: "#34d399"
    },
    {
      name: "Failures",
      data: Array.from({ length: 14 }, () =>
        Math.round((1 - successRate) * 100 + (Math.random() - 0.5) * 3)
      ),
      color: "#f87171"
    }
  ];

  return (
    <div className="relative space-y-6">
      {/* Background glow */}
      <div
        className="pointer-events-none absolute -left-20 -top-24 h-80 w-80 rounded-full bg-cyan-500/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-32 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl"
        aria-hidden="true"
      />

      {/* Hero header */}
      <header className="relative overflow-hidden rounded-3xl border border-cyan-300/15 bg-gradient-to-br from-slate-950 via-slate-950 to-cyan-950/40 p-7 shadow-2xl shadow-cyan-950/20">
        <div
          className="absolute right-0 top-0 h-full w-1/2 bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.12),transparent_65%)]"
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Aether AI
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Mission Control Dashboard
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Executive command center for AI orchestration, workflow performance, cost posture, and platform readiness.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-300/20 bg-emerald-300/5 px-4 py-3">
              <span
                className="h-2.5 w-2.5 rounded-full bg-emerald-300 shadow-[0_0_14px_rgba(110,231,183,0.9)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-emerald-200">Platform status</p>
                <p className="text-sm font-semibold text-white">
                  {healthyServices}/{serviceCount} systems operational
                </p>
              </div>
            </div>
            {/* Cost sparkline in header */}
            <div className="hidden items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 xl:flex">
              <DollarSign className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <div>
                <p className="text-xs text-slate-500">Cost trend (14d)</p>
                <Sparkline data={costSparkline} color="#fbbf24" label="14-day cost trend" />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Executive signals */}
      <section aria-label="Executive signals">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {executiveSignals.map((signal) => (
            <div
              key={signal.label}
              className={`rounded-2xl border p-4 ${statusClass(signal.status)}`}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.16em] opacity-80">{signal.label}</p>
              <p className="mt-2 text-2xl font-semibold text-white">{signal.value}</p>
              <p className="mt-1 text-xs opacity-80">{signal.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* KPI row */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Active Agents"
          value={`${onlineAgents}/${agents.length}`}
          detail={`${averageAgentSuccess}% avg success`}
          delta={2.1}
          icon={Bot}
          tone="from-cyan-400 via-cyan-200 to-transparent"
          sparkData={Array.from({ length: 10 }, () => onlineAgents + (Math.random() - 0.5) * 2)}
        />
        <MetricCard
          label="Running Workflows"
          value={`${workflows?.activeRuns ?? 0}`}
          detail="across orchestration queues"
          delta={4.8}
          icon={Workflow}
          tone="from-violet-400 via-violet-200 to-transparent"
          sparkData={Array.from({ length: 10 }, () => (workflows?.activeRuns ?? 0) + (Math.random() - 0.5) * 3)}
        />
        <MetricCard
          label="Execution Metrics"
          value={`${(successRate * 100).toFixed(1)}%`}
          detail={`P95 ${((workflows?.p95LatencyMs ?? 0) / 1000).toFixed(1)}s`}
          delta={0.7}
          icon={Gauge}
          tone="from-emerald-400 via-emerald-200 to-transparent"
        />
        <MetricCard
          label="Cost Analytics"
          value={`$${Math.round(workflows?.costToday ?? 0).toLocaleString()}`}
          detail="estimated spend today"
          delta={-3.2}
          icon={DollarSign}
          tone="from-amber-400 via-amber-200 to-transparent"
        />
      </div>

      {/* Executive readiness row */}
      <ReadinessSection
        score={readinessScore}
        slaCompliance={slaCompliance}
        incidentCount={incidentCount}
        optimizationCount={optimizationCount}
      />

      {/* Orchestration + AI summary */}
      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <Panel title="AI Orchestration Insights" eyebrow="Live intelligence">
          <div className="grid gap-4 p-5 md:grid-cols-3">
            {(platform?.workflows.nodes ?? []).slice(0, 3).map((node, i) => (
              <div key={node.id} className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-cyan-200">0{i + 1}</span>
                  <RiskBadge risk={node.risk} />
                </div>
                <p className="mt-5 font-semibold text-white">{node.label}</p>
                <p className="mt-1 text-sm text-slate-400">{node.owner}</p>
                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                  <Zap className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  {node.latencyMs} ms
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="AI Executive Summary" eyebrow="Leadership brief">
          <div className="p-5 space-y-4">
            <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.04] p-4">
              <p className="text-sm leading-6 text-slate-300">
                Orchestration remains stable with {workflows?.activeRuns ?? 0} active runs and{" "}
                {averageAgentSuccess}% agent reliability. {criticalRecs > 0
                  ? `${criticalRecs} critical optimization${criticalRecs !== 1 ? "s" : ""} pending review.`
                  : "No critical issues detected."}
              </p>
            </div>
            <ReliabilityTrend successRate={successRate} />
            <Link
              href="/copilot"
              className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 hover:text-cyan-100"
            >
              Open Copilot briefing <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </Panel>
      </div>

      {/* Reliability chart + recommendations */}
      <div className="grid gap-4 xl:grid-cols-3">
        <Panel title="AI Utilization & Reliability" eyebrow="7-day trend" className="xl:col-span-2">
          <div className="p-5">
            <div className="mb-3 flex gap-4 text-xs">
              {throughputSeries.map((s) => (
                <span key={s.name} className="flex items-center gap-1.5">
                  <span className="inline-block h-2 w-6 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                  <span className="text-slate-400">{s.name}</span>
                </span>
              ))}
            </div>
            <MiniChart series={throughputSeries} height={80} title="7-day reliability and utilization trend" />
          </div>
        </Panel>

        <Panel title="Top Recommendations" eyebrow="Optimization engine">
          <div className="divide-y divide-white/10">
            {recs.slice(0, 3).map((rec) => (
              <div key={rec.id} className="flex gap-4 p-4">
                <div className="mt-0.5 rounded-lg border border-amber-300/20 bg-amber-300/10 p-1.5 text-amber-200">
                  <Lightbulb className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-white">{rec.title}</p>
                    <RiskBadge risk={rec.severity} />
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-400 line-clamp-2">
                    {rec.description}
                  </p>
                </div>
              </div>
            ))}
            {recs.length === 0 ? (
              <p className="p-4 text-center text-sm text-slate-500">No recommendations.</p>
            ) : null}
          </div>
        </Panel>
      </div>

      {/* Deployment + Platform Health */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Deployment Status" eyebrow="Release environments">
          <div className="grid gap-3 p-5 sm:grid-cols-3">
            {(runtime?.deployments ?? []).map((dep) => (
              <div
                key={dep.environment}
                className="rounded-xl border border-white/10 bg-white/[0.035] p-4"
              >
                <div className="flex items-center justify-between">
                  <Cloud className="h-4 w-4 text-violet-300" aria-hidden="true" />
                  <span
                    className={`h-2 w-2 rounded-full ${
                      dep.status === "ready" ? "bg-emerald-300" : "bg-amber-300"
                    }`}
                    aria-label={dep.status}
                  />
                </div>
                <p className="mt-4 font-semibold capitalize text-white">{dep.environment}</p>
                <p className="mt-1 truncate text-xs text-slate-500">{dep.revision}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Platform Health" eyebrow="Reliability posture">
          <div className="grid gap-3 p-5 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
              <ShieldCheck className="h-5 w-5 text-emerald-300" aria-hidden="true" />
              <p className="mt-3 text-2xl font-semibold text-white">
                {runtime?.observability.errorBudgetRemaining ?? 0}%
              </p>
              <p className="text-xs text-slate-500">Error budget</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
              <Activity className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              <p className="mt-3 text-2xl font-semibold text-white">
                {(runtime?.observability.tracesPerMinute ?? 0).toLocaleString()}
              </p>
              <p className="text-xs text-slate-500">Traces / min</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
              <CheckCircle2 className="h-5 w-5 text-violet-300" aria-hidden="true" />
              <p className="mt-3 text-2xl font-semibold text-white">{healthyServices}</p>
              <p className="text-xs text-slate-500">Healthy services</p>
            </div>
          </div>
        </Panel>
      </div>

      {/* AI Recommendation Center */}
      <section aria-label="AI Recommendation Center">
        <RecommendationCenter />
      </section>
    </div>
  );
}
