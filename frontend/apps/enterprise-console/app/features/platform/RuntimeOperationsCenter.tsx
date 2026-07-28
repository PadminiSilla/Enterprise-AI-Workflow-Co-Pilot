"use client";

import { memo, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Bot,
  ChevronDown,
  ChevronRight,
  Clock,
  DollarSign,
  Gauge,
  Hash,
  RotateCcw,
  Server,
  Zap
} from "lucide-react";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import { useObservabilitySnapshot, useLiveAgents, useRuntimeAnalytics } from "../../hooks/useObservability";
import {
  EnterpriseEmptyState,
  FilterBar,
  ProductSurface,
  Sparkline,
  SortableTh,
  StatusBadge,
  StatusDot,
  SurfaceHeader,
  TrendBadge
} from "../../components/platform/PlatformPrimitives";

// ─── Mock sparkline data helpers ──────────────────────────────────────────────

function mockSparkline(base: number, length = 16, volatility = 0.12) {
  const data: number[] = [];
  let v = base;
  for (let i = 0; i < length; i++) {
    v = Math.max(0, v + (Math.random() - 0.5) * base * volatility);
    data.push(Math.round(v * 10) / 10);
  }
  return data;
}

// ─── Metric Card ─────────────────────────────────────────────────────────────

function MetricCard({
  label,
  value,
  detail,
  delta,
  inverseColor = false,
  sparkData,
  sparkColor,
  sparkLabel,
  statusDot,
  icon: Icon
}: {
  label: string;
  value: string;
  detail: string;
  delta: number;
  inverseColor?: boolean;
  sparkData: number[];
  sparkColor: string;
  sparkLabel: string;
  statusDot?: "online" | "degraded" | "offline" | "running";
  icon: typeof Activity;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 p-4 transition hover:border-white/20">
      <div
        className="absolute inset-x-0 top-0 h-px opacity-60"
        style={{ background: `linear-gradient(90deg, ${sparkColor}, transparent)` }}
        aria-hidden="true"
      />
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {statusDot ? <StatusDot status={statusDot} label={`${label} status`} /> : null}
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">{label}</p>
        </div>
        <div
          className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 transition group-hover:text-cyan-300"
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="text-2xl font-semibold tracking-tight text-white">{value}</p>
      <div className="mt-1 flex items-center gap-2">
        <TrendBadge delta={delta} inverse={inverseColor} />
        <span className="text-xs text-slate-500">{detail}</span>
      </div>
      <div className="mt-3">
        <Sparkline data={sparkData} color={sparkColor} label={sparkLabel} />
      </div>
    </div>
  );
}

// ─── Execution Timeline Row ───────────────────────────────────────────────────

const ExecutionRow = memo(function ExecutionRow({
  execution
}: {
  execution: {
    id: string;
    workflowName: string;
    status: string;
    startedAt: string;
    steps: Array<{ id: string; name: string; status: string; durationMs: number; retries: number; agent?: string; metrics: { tokens: number; costUsd: number; latencyMs: number } }>;
  };
}) {
  const [expanded, setExpanded] = useState(false);
  const totalDuration = execution.steps.reduce((s, step) => s + step.durationMs, 0);
  const currentStep = execution.steps.find((step) => step.status === "running") ?? execution.steps[execution.steps.length - 1];
  const retries = execution.steps.reduce((s, step) => s + step.retries, 0);
  const progress = Math.round(
    (execution.steps.filter((step) => ["succeeded", "failed"].includes(step.status)).length /
      (execution.steps.length || 1)) *
      100
  );
  const maxDuration = Math.max(...execution.steps.map((step) => step.durationMs), 1);

  return (
    <div className="border-b border-white/10 last:border-0">
      <button
        type="button"
        className="flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-white/[0.025] focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        aria-label={`${execution.workflowName} execution details`}
      >
        <span className="mt-0.5 text-slate-500" aria-hidden="true">
          {expanded ? (
            <ChevronDown className="h-4 w-4 text-cyan-300" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="truncate font-medium text-white">{execution.workflowName}</span>
            <StatusBadge status={execution.status} />
            {retries > 0 ? (
              <span className="inline-flex items-center gap-1 text-xs text-amber-300">
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {retries} {retries === 1 ? "retry" : "retries"}
              </span>
            ) : null}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {(totalDuration / 1000).toFixed(1)}s total
            </span>
            {currentStep?.agent ? (
              <span className="flex items-center gap-1">
                <Bot className="h-3 w-3" aria-hidden="true" />
                {currentStep.agent}
              </span>
            ) : null}
            <span className="flex items-center gap-1">
              <Hash className="h-3 w-3" aria-hidden="true" />
              {currentStep?.name ?? "—"}
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-2.5">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
              <div
                className={[
                  "h-full rounded-full transition-all duration-500",
                  execution.status === "failed"
                    ? "bg-rose-400"
                    : execution.status === "succeeded"
                      ? "bg-emerald-400"
                      : "bg-cyan-400"
                ].join(" ")}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
        <span className="shrink-0 tabular-nums text-xs text-slate-500">
          {new Date(execution.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </span>
      </button>

      {expanded ? (
        <div className="animate-in fade-in slide-in-from-top-1 border-t border-white/5 bg-black/20 px-5 py-4 duration-150">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            Execution steps
          </p>
          <div className="space-y-2" role="list" aria-label="Execution steps">
            {execution.steps.map((step) => (
              <div
                key={step.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-neutral-950/50 px-4 py-2.5 text-sm"
                role="listitem"
              >
                <StatusBadge status={step.status} />
                <span className="min-w-0 flex-1 truncate font-medium text-white">{step.name}</span>
                {step.agent ? (
                  <span className="shrink-0 text-xs text-slate-400">{step.agent}</span>
                ) : null}
                <div
                  className="shrink-0 text-xs text-slate-500 tabular-nums"
                  title="Step duration"
                >
                  {(step.durationMs / 1000).toFixed(2)}s
                </div>
                {/* Duration bar */}
                <div className="hidden w-20 shrink-0 sm:block" aria-hidden="true">
                  <div className="h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-cyan-400/60"
                      style={{ width: `${(step.durationMs / maxDuration) * 100}%` }}
                    />
                  </div>
                </div>
                <div className="hidden shrink-0 gap-3 text-xs text-slate-500 sm:flex tabular-nums">
                  <span>{step.metrics.tokens.toLocaleString()} tok</span>
                  <span>${step.metrics.costUsd.toFixed(4)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
});

// ─── Agent Health Table ───────────────────────────────────────────────────────

type AgentSortField = "name" | "status" | "queueDepth" | "avgLatencyMs" | "successRate" | "lastHeartbeat" | "cpu" | "memory" | "activeTasks";

function deriveAgentLoad(agent: { queueDepth: number; tokensPerMinute: number; avgLatencyMs: number; status: string }) {
  const cpu = Math.min(98, Math.round(28 + agent.queueDepth * 4 + agent.tokensPerMinute / 420));
  const memory = Math.min(96, Math.round(34 + agent.avgLatencyMs / 420 + agent.queueDepth * 2.4));
  const activeTasks = agent.status === "executing" ? Math.max(1, Math.ceil(agent.queueDepth / 2)) : agent.status === "thinking" ? 1 : 0;
  return { cpu, memory, activeTasks, responseTimeMs: agent.avgLatencyMs };
}

function AgentHealthTable() {
  const { data } = useLiveAgents();
  const agents = data ?? [];
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortField, setSortField] = useState<AgentSortField>("status");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  function handleSort(field: string) {
    if (field === sortField) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field as AgentSortField);
      setSortDir("asc");
    }
  }

  const filtered = useMemo(() => {
    return [...agents]
      .filter((agent) => {
        if (statusFilter !== "all" && agent.status !== statusFilter) return false;
        if (search && !agent.name.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        const mul = sortDir === "asc" ? 1 : -1;
        if (sortField === "cpu" || sortField === "memory" || sortField === "activeTasks") {
          const av = deriveAgentLoad(a)[sortField];
          const bv = deriveAgentLoad(b)[sortField];
          return (av - bv) * mul;
        }
        const av = a[sortField as keyof typeof a] as number | string;
        const bv = b[sortField as keyof typeof b] as number | string;
        return typeof av === "string"
          ? av.localeCompare(bv as string) * mul
          : ((av as number) - (bv as number)) * mul;
      });
  }, [agents, search, statusFilter, sortField, sortDir]);

  if (agents.length === 0) {
    return (
      <EnterpriseEmptyState
        icon={Bot}
        title="No agents registered"
        description="Deploy agents to the runtime to start monitoring health, queue depth, and performance."
        primaryAction={{ label: "View Agent Registry", onClick: () => {} }}
      />
    );
  }

  return (
    <div>
      <FilterBar
        search={search}
        onSearch={setSearch}
        filters={["all", "idle", "thinking", "executing", "waiting", "failed"]}
        active={statusFilter}
        onFilter={setStatusFilter}
        placeholder="Search agents…"
      />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1080px] border-collapse text-sm" role="table">
          <thead>
            <tr className="border-b border-white/10">
              <SortableTh label="Agent" field="name" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Status</th>
              <SortableTh label="CPU" field="cpu" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <SortableTh label="Memory" field="memory" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <SortableTh label="Queue" field="queueDepth" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <SortableTh label="Active Tasks" field="activeTasks" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <SortableTh label="Response Time" field="avgLatencyMs" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <SortableTh label="Success %" field="successRate" activeField={sortField} direction={sortDir} onSort={handleSort} />
              <SortableTh label="Last Heartbeat" field="lastHeartbeat" activeField={sortField} direction={sortDir} onSort={handleSort} />
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {filtered.map((agent) => {
              const load = deriveAgentLoad(agent);
              const statusVal = agent.status as "idle" | "thinking" | "executing" | "waiting" | "failed";
              const dotStatus: "online" | "degraded" | "offline" | "running" =
                statusVal === "executing" ? "running"
                : statusVal === "thinking" || statusVal === "waiting" ? "degraded"
                : statusVal === "failed" ? "offline"
                : "online";
              return (
                <tr key={agent.id} className="transition hover:bg-white/[0.025]">
                  <td className="px-4 py-3 font-medium text-white">{agent.name}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <StatusDot status={dotStatus} label={agent.status} />
                      <StatusBadge status={agent.status} />
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-300">
                    <span className={load.cpu > 80 ? "text-amber-300" : ""}>{load.cpu}%</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-300">
                    <span className={load.memory > 85 ? "text-amber-300" : ""}>{load.memory}%</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-300">
                    <span className={agent.queueDepth > 10 ? "text-amber-300" : ""}>
                      {agent.queueDepth}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-300">{load.activeTasks}</td>
                  <td className="px-4 py-3 tabular-nums text-slate-300">
                    <span className={agent.avgLatencyMs > 3000 ? "text-amber-300" : ""}>
                      {load.responseTimeMs.toLocaleString()} ms
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-slate-300">
                    <span className={(agent.successRate <= 1 ? agent.successRate < 0.8 : agent.successRate < 80) ? "text-rose-300" : "text-emerald-300"}>
                      {Math.round(agent.successRate <= 1 ? agent.successRate * 100 : agent.successRate)}%
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {new Date(agent.lastHeartbeat).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit"
                    })}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No agents match the current filter.</p>
        ) : null}
      </div>
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function RuntimeOperationsCenter() {
  const { data: platform } = usePlatformSnapshot();
  const { data: obs } = useObservabilitySnapshot();
  const { data: analytics } = useRuntimeAnalytics();

  const throughputData = analytics?.throughput ?? [];
  const executions = obs?.executions ?? [];
  const agents = platform?.agents ?? [];
  const onlineAgents = agents.filter((a) => a.status === "online").length;
  const totalQueue = agents.reduce((s, a) => s + a.queueDepth, 0);
  const successRate = platform?.workflows.successRate ?? 0;
  const failureRate = 1 - successRate;
  const avgLatency = platform?.workflows.p95LatencyMs ?? 0;
  const costToday = platform?.workflows.costToday ?? 0;

  const execSparkline = throughputData.map((p) => p.executions);
  const failSparkline = throughputData.map((p) => p.failures);
  const latSparkline = useMemo(() => mockSparkline(avgLatency, 16), [avgLatency]);
  const queueSparkline = useMemo(() => mockSparkline(totalQueue, 16), [totalQueue]);
  const costSparkline = useMemo(() => mockSparkline(costToday / 24, 16), [costToday]);
  const tokenSparkline = useMemo(() => mockSparkline(120000, 16), []);

  const metrics = [
    {
      label: "Active Workflows",
      value: `${platform?.workflows.activeRuns ?? 0}`,
      detail: "across all queues",
      delta: 4.2,
      sparkData: execSparkline,
      sparkColor: "#67e8f9",
      sparkLabel: "Active workflow trend",
      statusDot: "running" as const,
      icon: Activity
    },
    {
      label: "Running Agents",
      value: `${onlineAgents}/${agents.length}`,
      detail: "registry availability",
      delta: -1.3,
      inverseColor: true,
      sparkData: useMemo(() => mockSparkline(onlineAgents, 16), [onlineAgents]),
      sparkColor: "#a78bfa",
      sparkLabel: "Agent count trend",
      statusDot: onlineAgents > 0 ? ("online" as const) : ("offline" as const),
      icon: Bot
    },
    {
      label: "Queue Depth",
      value: `${totalQueue}`,
      detail: "total pending tasks",
      delta: 8.1,
      inverseColor: true,
      sparkData: queueSparkline,
      sparkColor: "#fbbf24",
      sparkLabel: "Queue depth trend",
      icon: Hash
    },
    {
      label: "Success Rate",
      value: `${(successRate * 100).toFixed(1)}%`,
      detail: "last 24 hours",
      delta: 0.7,
      sparkData: useMemo(() => mockSparkline(successRate * 100, 16, 0.05), [successRate]),
      sparkColor: "#34d399",
      sparkLabel: "Success rate trend",
      icon: Gauge
    },
    {
      label: "Failure Rate",
      value: `${(failureRate * 100).toFixed(1)}%`,
      detail: "last 24 hours",
      delta: -0.4,
      sparkData: failSparkline.length ? failSparkline : useMemo(() => mockSparkline(failureRate * 100, 16, 0.1), [failureRate]),
      sparkColor: "#f87171",
      sparkLabel: "Failure rate trend",
      inverseColor: true,
      icon: AlertCircle
    },
    {
      label: "Avg Latency",
      value: `${(avgLatency / 1000).toFixed(2)}s`,
      detail: "P95 execution time",
      delta: -3.1,
      sparkData: latSparkline,
      sparkColor: "#38bdf8",
      sparkLabel: "Latency trend",
      icon: Clock
    },
    {
      label: "Token Usage",
      value: "120K",
      detail: "tokens / hour",
      delta: 11.4,
      sparkData: tokenSparkline,
      sparkColor: "#c084fc",
      sparkLabel: "Token usage trend",
      inverseColor: true,
      icon: Zap
    },
    {
      label: "Est. Cost Today",
      value: `$${Math.round(costToday).toLocaleString()}`,
      detail: "workflow execution",
      delta: 2.8,
      sparkData: costSparkline,
      sparkColor: "#fb923c",
      sparkLabel: "Cost trend",
      inverseColor: true,
      icon: DollarSign
    },
    {
      label: "Active Executions",
      value: `${executions.length}`,
      detail: "live timeline",
      delta: 0,
      sparkData: execSparkline.length ? execSparkline : useMemo(() => mockSparkline(executions.length || 1, 16), [executions.length]),
      sparkColor: "#22d3ee",
      sparkLabel: "Active execution trend",
      statusDot: executions.length > 0 ? ("running" as const) : ("offline" as const),
      icon: Server
    }
  ];

  const lastUpdated = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className="space-y-6" data-testid="runtime-operations-center">
      {/* KPI Grid */}
      <section aria-label="Runtime KPIs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            Live metrics · auto-refreshes every 15 s
          </p>
          <p className="text-xs text-slate-500" aria-live="polite">
            Last updated {lastUpdated}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((m) => (
            <MetricCard key={m.label} {...m} />
          ))}
        </div>
      </section>

      {/* Execution Timeline */}
      <ProductSurface>
        <SurfaceHeader
          title="Live Workflow Executions"
          eyebrow="Execution timeline"
          action={
            <span className="text-xs text-slate-400">
              {executions.length} execution{executions.length !== 1 ? "s" : ""}
            </span>
          }
        />
        {executions.length === 0 ? (
          <div className="p-5">
            <EnterpriseEmptyState
              icon={Server}
              title="No active executions"
              description="Workflow executions will appear here in real time once they start. Trigger a workflow to begin."
              primaryAction={{ label: "Open Workflow Studio", onClick: () => {} }}
              secondaryAction={{ label: "View History", onClick: () => {} }}
            />
          </div>
        ) : (
          <div role="list" aria-label="Active executions">
            {executions.map((exec) => (
              <div key={exec.id} role="listitem">
                <ExecutionRow execution={exec} />
              </div>
            ))}
          </div>
        )}
      </ProductSurface>

      {/* Agent Health */}
      <ProductSurface>
        <SurfaceHeader title="Agent Health Dashboard" eyebrow="Runtime workforce" />
        <AgentHealthTable />
      </ProductSurface>
    </div>
  );
}
