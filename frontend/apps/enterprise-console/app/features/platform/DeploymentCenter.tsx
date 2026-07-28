"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  CheckCircle2,
  Clock,
  Cloud,
  Layers,
  RotateCcw
} from "lucide-react";
import { useRuntimeSnapshot } from "../../hooks/useRuntimeSnapshot";
import {
  EnterpriseEmptyState,
  ProductSurface,
  RiskBadge,
  StatusBadge,
  StatusDot,
  SurfaceHeader
} from "../../components/platform/PlatformPrimitives";

type DeploymentStatus = "ready" | "healthy" | "progressing" | "degraded" | "failed" | string;

function statusIcon(status: DeploymentStatus) {
  if (["ready", "healthy"].includes(status))
    return <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden="true" />;
  if (["progressing", "degraded"].includes(status))
    return <AlertTriangle className="h-4 w-4 text-amber-300" aria-hidden="true" />;
  return <AlertTriangle className="h-4 w-4 text-rose-300" aria-hidden="true" />;
}

function EnvironmentCard({
  deployment
}: {
  deployment: {
    environment: string;
    url: string;
    namespace: string;
    revision: string;
    status: string;
  };
}) {
  const [rolling, setRolling] = useState(false);
  const isHealthy = ["ready", "healthy"].includes(deployment.status);
  const canRollback = deployment.revision && deployment.revision.includes(".");

  async function handleRollback() {
    setRolling(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 1500));
    setRolling(false);
  }

  return (
    <div
      className={[
        "relative overflow-hidden rounded-2xl border p-5 transition",
        isHealthy
          ? "border-emerald-400/20 bg-emerald-400/[0.03]"
          : "border-amber-400/20 bg-amber-400/[0.03]"
      ].join(" ")}
    >
      {/* Health accent line */}
      <div
        className={[
          "absolute inset-x-0 top-0 h-0.5",
          isHealthy
            ? "bg-gradient-to-r from-emerald-400/50 to-transparent"
            : "bg-gradient-to-r from-amber-400/50 to-transparent"
        ].join(" ")}
        aria-hidden="true"
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="rounded-lg border border-white/10 bg-white/5 p-2 text-violet-300">
            <Cloud className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              {deployment.environment}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusDot
            status={isHealthy ? "online" : "degraded"}
            label={deployment.status}
          />
          {statusIcon(deployment.status)}
        </div>
      </div>

      <p className="mt-4 font-semibold text-white">{deployment.url}</p>
      <p className="mt-0.5 text-xs text-slate-500">{deployment.namespace}</p>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-black/20 px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Version</p>
          <p className="mt-0.5 font-mono text-xs font-semibold text-slate-300 truncate">
            {deployment.revision}
          </p>
        </div>
        <div className="rounded-lg bg-black/20 px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500">Status</p>
          <div className="mt-0.5">
            <StatusBadge status={deployment.status} />
          </div>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <a
          href={deployment.url.startsWith("http") ? deployment.url : `https://${deployment.url}`}
          target="_blank"
          rel="noreferrer"
          className="flex-1 rounded-lg border border-white/10 py-1.5 text-center text-xs font-medium text-slate-300 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          Open
        </a>
        <button
          type="button"
          disabled={!canRollback || rolling}
          onClick={() => void handleRollback()}
          className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-amber-400/10 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
          aria-label={`Rollback ${deployment.environment}`}
          title={canRollback ? "Rollback to previous version" : "No rollback available"}
        >
          {rolling ? (
            <span
              className="h-3.5 w-3.5 rounded-full border border-current border-t-transparent"
              style={{ animation: "spin 0.7s linear infinite" }}
              aria-hidden="true"
            />
          ) : (
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Rollback
        </button>
      </div>
    </div>
  );
}

function DeploymentTable({
  deployments
}: {
  deployments: Array<{
    environment: string;
    url: string;
    namespace: string;
    revision: string;
    status: string;
  }>;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[540px] border-collapse text-sm" role="table">
        <thead>
          <tr className="border-b border-white/10">
            <th scope="col" className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Environment</th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Version</th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Status</th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Health</th>
            <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Namespace</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {deployments.map((dep) => {
            const isHealthy = ["ready", "healthy"].includes(dep.status);
            return (
              <tr key={dep.environment} className="transition hover:bg-white/[0.025]">
                <td className="px-5 py-3 font-medium capitalize text-white">
                  {dep.environment}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-300 truncate max-w-[120px]">
                  {dep.revision}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={dep.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <StatusDot status={isHealthy ? "online" : "degraded"} label={dep.status} />
                    <RiskBadge risk={isHealthy ? "low" : "medium"} />
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{dep.namespace}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function DeploymentCenter() {
  const { data: runtime } = useRuntimeSnapshot();
  const deployments = runtime?.deployments ?? [];

  const healthy = deployments.filter((d) => ["ready", "healthy"].includes(d.status)).length;
  const degraded = deployments.filter((d) => !["ready", "healthy"].includes(d.status)).length;

  return (
    <div className="space-y-6">
      {/* Summary row */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.04] px-5 py-4">
          <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-300" aria-hidden="true" />
          <div>
            <p className="text-2xl font-bold text-white">{healthy}</p>
            <p className="text-xs text-emerald-300">Healthy deployments</p>
          </div>
        </div>
        <div className={[
          "flex items-center gap-4 rounded-2xl border px-5 py-4",
          degraded > 0 ? "border-amber-400/20 bg-amber-400/[0.04]" : "border-white/10 bg-white/[0.02]"
        ].join(" ")}>
          <AlertTriangle className={["h-8 w-8 shrink-0", degraded > 0 ? "text-amber-300" : "text-slate-600"].join(" ")} aria-hidden="true" />
          <div>
            <p className="text-2xl font-bold text-white">{degraded}</p>
            <p className={["text-xs", degraded > 0 ? "text-amber-300" : "text-slate-500"].join(" ")}>
              {degraded > 0 ? "Degraded deployments" : "No issues"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-5 py-4">
          <ArrowDownLeft className="h-8 w-8 shrink-0 text-slate-400" aria-hidden="true" />
          <div>
            <p className="text-2xl font-bold text-white">{deployments.length}</p>
            <p className="text-xs text-slate-400">Total environments</p>
          </div>
        </div>
      </div>

      {/* Environment cards */}
      <section aria-label="Deployment environments">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
          Environments
        </p>
        {deployments.length === 0 ? (
          <EnterpriseEmptyState
            icon={Layers}
            title="No deployments found"
            description="Deployment environments will appear here once configured. Connect your CI/CD pipeline to enable live deployment tracking."
            primaryAction={{ label: "Configure Deployments", onClick: () => {} }}
            secondaryAction={{ label: "View Documentation", onClick: () => {} }}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {deployments.map((dep) => (
              <EnvironmentCard key={dep.environment} deployment={dep} />
            ))}
          </div>
        )}
      </section>

      {/* Deployment history table */}
      {deployments.length > 0 ? (
        <ProductSurface>
          <SurfaceHeader
            title="Deployment History"
            eyebrow="All environments"
            action={
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Last updated just now</span>
              </div>
            }
          />
          <DeploymentTable deployments={deployments} />
        </ProductSurface>
      ) : null}
    </div>
  );
}
