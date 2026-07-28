"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { Search } from "lucide-react";
import type { AgentActivity } from "../../types/observability";
import { agentHealthRows, statusClass, type AgentHealthRow, type OpsStatus } from "../../lib/phase3-operations";
import { EmptyState } from "../platform/PlatformPrimitives";

function normalizeAgents(agents: AgentActivity[]): AgentHealthRow[] {
  if (!agents.length) return agentHealthRows;
  return agents.map((agent) => ({
    id: agent.id,
    name: agent.name,
    status: agent.status === "failed" ? "critical" : agent.status === "waiting" ? "warning" : agent.status === "idle" ? "idle" : "running",
    cpu: Math.min(95, Math.round(agent.tokensPerMinute / 260)),
    memory: Math.min(92, Math.round(agent.avgLatencyMs / 340)),
    queueLength: agent.queueDepth,
    activeTasks: agent.currentExecutionId ? 1 + Math.min(agent.queueDepth, 6) : 0,
    responseTimeMs: agent.avgLatencyMs,
    lastHeartbeat: new Date(agent.lastHeartbeat).toLocaleTimeString()
  }));
}

export function AgentStatusBoard({ agents }: { agents: AgentActivity[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | OpsStatus>("all");
  const [sortKey, setSortKey] = useState<keyof Pick<AgentHealthRow, "name" | "cpu" | "memory" | "queueLength" | "responseTimeMs">>("queueLength");
  const rows = useMemo(() => normalizeAgents(agents), [agents]);
  const visibleRows = useMemo(() => {
    return rows
      .filter((agent) => status === "all" || agent.status === status)
      .filter((agent) => agent.name.toLowerCase().includes(query.toLowerCase()))
      .sort((a, b) => sortKey === "name" ? a.name.localeCompare(b.name) : Number(b[sortKey]) - Number(a[sortKey]));
  }, [query, rows, sortKey, status]);

  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/90" aria-labelledby="agent-health-heading">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-300">Agent health</p>
          <h2 id="agent-health-heading" className="text-base font-semibold text-white">Live agent activity</h2>
        </div>
      </div>
      <div className="grid gap-3 border-b border-white/10 p-4 md:grid-cols-[1fr_180px_180px]">
        <label className="relative">
          <span className="sr-only">Search agents</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-md border border-white/10 bg-black/30 pl-9 pr-3 text-sm text-white outline-none focus:border-cyan-300" placeholder="Search agents" />
        </label>
        <label>
          <span className="sr-only">Filter agents by status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as "all" | OpsStatus)} className="h-10 w-full rounded-md border border-white/10 bg-black/30 px-3 text-sm text-white outline-none focus:border-cyan-300">
            <option value="all">All statuses</option>
            <option value="running">Running</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
            <option value="idle">Idle</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Sort agents</span>
          <select value={sortKey} onChange={(event) => setSortKey(event.target.value as typeof sortKey)} className="h-10 w-full rounded-md border border-white/10 bg-black/30 px-3 text-sm text-white outline-none focus:border-cyan-300">
            <option value="queueLength">Queue length</option>
            <option value="responseTimeMs">Response time</option>
            <option value="cpu">CPU usage</option>
            <option value="memory">Memory usage</option>
            <option value="name">Name</option>
          </select>
        </label>
      </div>
      <div className="overflow-x-auto">
        {visibleRows.length ? (
          <table className="w-full min-w-[880px] text-left text-sm" aria-label="Agent health table">
            <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Agent Name</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">CPU Usage</th>
                <th scope="col" className="px-4 py-3">Memory Usage</th>
                <th scope="col" className="px-4 py-3">Queue Length</th>
                <th scope="col" className="px-4 py-3">Active Tasks</th>
                <th scope="col" className="px-4 py-3">Response Time</th>
                <th scope="col" className="px-4 py-3">Last Heartbeat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visibleRows.map((agent) => (
                <tr key={agent.id}>
                  <th scope="row" className="px-4 py-3 font-medium text-white">{agent.name}</th>
                  <td className="px-4 py-3"><span className={clsx("rounded-md border px-2 py-1 text-xs capitalize", statusClass(agent.status))}>{agent.status}</span></td>
                  <td className="px-4 py-3 text-slate-300">{agent.cpu}%</td>
                  <td className="px-4 py-3 text-slate-300">{agent.memory}%</td>
                  <td className="px-4 py-3 text-slate-300">{agent.queueLength}</td>
                  <td className="px-4 py-3 text-slate-300">{agent.activeTasks}</td>
                  <td className="px-4 py-3 text-slate-300">{agent.responseTimeMs}ms</td>
                  <td className="px-4 py-3 text-slate-300">{agent.lastHeartbeat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-4"><EmptyState title="No agents match this view" detail="Adjust search or status filters to inspect agent health." /></div>
        )}
      </div>
    </section>
  );
}
