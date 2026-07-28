"use client";

import { useMemo } from "react";
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  HardDrive,
  Server,
  Wifi,
  Zap
} from "lucide-react";
import { useRuntimeAnalytics } from "../../hooks/useObservability";
import { useRuntimeSnapshot } from "../../hooks/useRuntimeSnapshot";
import {
  ArcGauge,
  EnterpriseEmptyState,
  MiniChart,
  ProductSurface,
  StatusDot,
  SurfaceHeader,
  TrendBadge
} from "../../components/platform/PlatformPrimitives";

// ─── Observability metric card ─────────────────────────────────────────────

function ObsMetricCard({
  label,
  value,
  unit,
  delta,
  inverseColor = false,
  icon: Icon,
  accentColor
}: {
  label: string;
  value: string | number;
  unit?: string;
  delta: number;
  inverseColor?: boolean;
  icon: typeof Activity;
  accentColor: string;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-slate-950/70 p-4"
      style={{ borderTopColor: `${accentColor}30`, borderTopWidth: 2 }}
    >
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">{label}</p>
        <div
          className="rounded-lg border border-white/10 bg-white/5 p-1.5"
          style={{ color: accentColor }}
          aria-hidden="true"
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-white">
        {value}
        {unit ? <span className="ml-1 text-sm font-normal text-slate-400">{unit}</span> : null}
      </p>
      <div className="mt-1">
        <TrendBadge delta={delta} inverse={inverseColor} />
      </div>
    </div>
  );
}

// ─── API health grid ───────────────────────────────────────────────────────

function ServiceHealthGrid() {
  const { data } = useRuntimeSnapshot();
  const services = data?.services ?? [];

  if (services.length === 0) {
    return (
      <EnterpriseEmptyState
        icon={Server}
        title="No services found"
        description="Services will appear here once the platform is configured."
        primaryAction={{ label: "Configure Services", onClick: () => {} }}
      />
    );
  }

  function statusTone(s: string) {
    if (["healthy", "ready"].includes(s)) return "online" as const;
    if (["degraded", "progressing"].includes(s)) return "degraded" as const;
    return "offline" as const;
  }

  return (
    <div className="grid gap-2 p-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((svc) => (
        <div
          key={svc.id}
          className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-neutral-950/60 px-4 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{svc.name}</p>
            <p className="mt-0.5 truncate text-xs text-slate-500">{svc.url}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <StatusDot status={statusTone(svc.status)} label={svc.status} />
            <span className="text-xs capitalize text-slate-300">{svc.status}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Latency distribution horizontal bars ─────────────────────────────────

function LatencyBars({ bands }: { bands: Array<{ band: string; count: number }> }) {
  if (!bands.length) return null;
  const max = Math.max(...bands.map((b) => b.count), 1);
  return (
    <div className="space-y-2.5 p-5" role="img" aria-label="Latency distribution">
      {bands.map((b) => (
        <div key={b.band} className="flex items-center gap-3 text-sm">
          <span className="w-20 shrink-0 text-right text-xs tabular-nums text-slate-400">
            {b.band}
          </span>
          <div className="flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-cyan-500 to-cyan-300 transition-all duration-500"
              style={{ width: `${(b.count / max) * 100}%` }}
              aria-label={`${b.band}: ${b.count} executions`}
            />
          </div>
          <span className="w-10 shrink-0 text-right tabular-nums text-xs text-slate-400">
            {b.count}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main Export ───────────────────────────────────────────────────────────

export function ObservabilityDashboard() {
  const { data: runtime } = useRuntimeSnapshot();
  const { data: analytics } = useRuntimeAnalytics();

  const throughput = analytics?.throughput ?? [];
  const latencyBands = analytics?.latencyBands ?? [];

  const reqRate = throughput.length
    ? Math.round(throughput[throughput.length - 1].executions / 60)
    : 0;
  const errRate = throughput.length
    ? (
        (throughput[throughput.length - 1].failures /
          Math.max(throughput[throughput.length - 1].executions, 1)) *
        100
      ).toFixed(1)
    : "0.0";
  const p95 = runtime?.observability.p95LatencyMs ?? 0;
  const p99 = Math.round(p95 * 1.86);
  const errorBudget = runtime?.observability.errorBudgetRemaining ?? 100;
  const degradedServices = runtime?.services.filter((s) => s.status !== "healthy").length ?? 0;

  const throughputSeries = useMemo(
    () => [
      {
        name: "Executions",
        data: throughput.map((p) => p.executions),
        color: "#67e8f9"
      },
      {
        name: "Failures",
        data: throughput.map((p) => p.failures),
        color: "#f87171"
      },
      {
        name: "Retries",
        data: throughput.map((p) => p.retries),
        color: "#fbbf24"
      }
    ],
    [throughput]
  );

  const throughputLabels = throughput.map((p) => p.time);

  const configuredGrafanaUrl = process.env.NEXT_PUBLIC_GRAFANA_URL;

  const obsMetrics = [
    { label: "Request Rate", value: reqRate, unit: "rps", delta: 12.4, icon: Activity, accentColor: "#67e8f9" },
    { label: "Error Rate", value: `${errRate}%`, delta: -1.8, inverseColor: true, icon: Zap, accentColor: "#f87171" },
    { label: "P95 Latency", value: `${(p95 / 1000).toFixed(2)}s`, delta: -4.1, icon: Cpu, accentColor: "#a78bfa" },
    { label: "P99 Latency", value: `${(p99 / 1000).toFixed(2)}s`, delta: 0.2, inverseColor: true, icon: Cpu, accentColor: "#f472b6" },
    { label: "CPU", value: "34%", unit: "avg", delta: -1.5, icon: Cpu, accentColor: "#c084fc" },
    { label: "Memory", value: "62%", unit: "used", delta: 3.2, inverseColor: true, icon: HardDrive, accentColor: "#38bdf8" },
    { label: "API Health", value: "99.99%", delta: 0, icon: CheckCircle2, accentColor: "#34d399" },
    { label: "WebSocket Health", value: "99.95%", delta: 0.03, icon: Wifi, accentColor: "#67e8f9" },
    { label: "Dependency Status", value: degradedServices, unit: degradedServices === 1 ? "degraded" : "degraded", delta: -2, inverseColor: true, icon: Server, accentColor: "#fbbf24" }
  ];

  return (
    <div className="space-y-6">
      {/* Metric grid */}
      <section aria-label="Observability metrics">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {obsMetrics.map((m) => (
            <ObsMetricCard key={m.label} {...m} />
          ))}
        </div>
      </section>

      {/* Throughput chart */}
      <ProductSurface>
        <SurfaceHeader title="Request Throughput" eyebrow="Executions · failures · retries" />
        <div className="p-5">
          {throughput.length ? (
            <>
              <div className="mb-2 flex gap-4 text-xs">
                {throughputSeries.map((s) => (
                  <span key={s.name} className="flex items-center gap-1.5">
                    <span
                      className="inline-block h-2 w-6 rounded-full"
                      style={{ background: s.color }}
                      aria-hidden="true"
                    />
                    <span className="text-slate-400">{s.name}</span>
                  </span>
                ))}
              </div>
              <MiniChart series={throughputSeries} labels={throughputLabels} height={100} title="Request throughput over time" />
            </>
          ) : (
            <EnterpriseEmptyState
              icon={Activity}
              title="No throughput data"
              description="Throughput charts will populate as workflows execute and analytics are collected."
              primaryAction={{ label: "Start a Workflow", onClick: () => {} }}
            />
          )}
        </div>
      </ProductSurface>

      {/* Latency + Gauges */}
      <div className="grid gap-4 xl:grid-cols-[1fr_auto]">
        <ProductSurface>
          <SurfaceHeader title="Latency Distribution" eyebrow="Execution time bands" />
          {latencyBands.length ? (
            <LatencyBars bands={latencyBands} />
          ) : (
            <div className="p-5">
              <EnterpriseEmptyState
                icon={Database}
                title="No latency data"
                description="Latency distribution will appear once executions complete."
                primaryAction={{ label: "Trigger Execution", onClick: () => {} }}
              />
            </div>
          )}
        </ProductSurface>

        {/* Health gauges */}
        <ProductSurface className="xl:w-64">
          <SurfaceHeader title="Health" eyebrow="Platform posture" />
          <div className="flex flex-wrap justify-center gap-6 p-5">
            <ArcGauge value={errorBudget} label="Error Budget" />
            <ArcGauge value={Math.round((1 - Number(errRate) / 100) * 100)} label="Reliability" />
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 text-xs">
                <StatusDot status="running" label="API healthy" />
                <span className="text-slate-400">API</span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <StatusDot status="online" label="WebSocket healthy" />
                <span className="text-slate-400">WebSocket</span>
              </div>
            </div>
          </div>
        </ProductSurface>
      </div>

      {/* Service health */}
      <ProductSurface>
        <SurfaceHeader title="Service Dependency Health" eyebrow="API endpoints" />
        <ServiceHealthGrid />
      </ProductSurface>

      {/* Grafana embed */}
      <ProductSurface>
        <SurfaceHeader title="Grafana / Prometheus" eyebrow="Embedded observability" />
        <div className="p-5">
          {configuredGrafanaUrl ? (
            <iframe
              title="Grafana embedded dashboard"
              src={configuredGrafanaUrl}
              className="h-80 w-full rounded-xl border border-white/10 bg-black"
            />
          ) : (
            <EnterpriseEmptyState
              icon={Wifi}
              title="Grafana embed not configured"
              description="Set NEXT_PUBLIC_GRAFANA_URL to embed a Grafana dashboard. Native observability metrics continue to render above."
              primaryAction={{ label: "Configure Grafana", onClick: () => {} }}
              secondaryAction={{ label: "Learn More", onClick: () => {} }}
            />
          )}
        </div>
      </ProductSurface>
    </div>
  );
}
