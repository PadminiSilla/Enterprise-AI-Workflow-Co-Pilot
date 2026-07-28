"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { CirclePause, CirclePlay, Radio, Search, Trash2 } from "lucide-react";
import type { EventRecord } from "../../types/observability";
import { EmptyState } from "../platform/PlatformPrimitives";
import { eventStreamRows, statusClass, type OpsEvent } from "../../lib/phase3-operations";

function normalizeEvents(events: EventRecord[]): OpsEvent[] {
  if (!events.length) return eventStreamRows;
  return events.map((event) => ({
    id: event.id,
    timestamp: new Date(event.timestamp).toLocaleTimeString(),
    workflow: event.executionId ?? event.correlationId,
    source: event.source,
    severity: event.severity,
    eventType: event.type,
    status: event.severity === "error" ? "failed" : event.severity === "warn" ? "warning" : "running"
  }));
}

export function EventStreamPanel({ events, compact = false }: { events: EventRecord[]; compact?: boolean }) {
  const [query, setQuery] = useState("");
  const [severity, setSeverity] = useState<"all" | OpsEvent["severity"]>("all");
  const [paused, setPaused] = useState(false);
  const [cleared, setCleared] = useState(false);
  const rows = useMemo(() => normalizeEvents(events), [events]);
  const visibleRows = useMemo(() => {
    if (cleared) return [];
    return rows
      .filter((event) => severity === "all" || event.severity === severity)
      .filter((event) => `${event.workflow} ${event.source} ${event.eventType}`.toLowerCase().includes(query.toLowerCase()));
  }, [cleared, query, rows, severity]);

  return (
    <section className="rounded-lg border border-white/10 bg-slate-950/90" aria-labelledby="event-stream-heading">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-300">{paused ? "Paused" : "Auto-scroll enabled"}</p>
          <h2 id="event-stream-heading" className="text-base font-semibold text-white">Realtime event stream</h2>
        </div>
        <Radio className="h-4 w-4 text-sky-300" aria-hidden="true" />
      </div>
      <div className="grid gap-3 border-b border-white/10 p-4 lg:grid-cols-[1fr_160px_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search events</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="h-10 w-full rounded-md border border-white/10 bg-black/30 pl-9 pr-3 text-sm text-white outline-none focus:border-cyan-300" placeholder="Search events" />
        </label>
        <label>
          <span className="sr-only">Filter by severity</span>
          <select value={severity} onChange={(event) => setSeverity(event.target.value as typeof severity)} className="h-10 w-full rounded-md border border-white/10 bg-black/30 px-3 text-sm text-white outline-none focus:border-cyan-300">
            <option value="all">All severity</option>
            <option value="debug">Debug</option>
            <option value="info">Info</option>
            <option value="warn">Warn</option>
            <option value="error">Error</option>
          </select>
        </label>
        <button type="button" onClick={() => setPaused((value) => !value)} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300" aria-pressed={paused}>
          {paused ? <CirclePlay className="h-4 w-4" /> : <CirclePause className="h-4 w-4" />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button type="button" onClick={() => setCleared(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
          <Trash2 className="h-4 w-4" /> Clear
        </button>
      </div>
      <div className={clsx("overflow-auto", compact ? "max-h-[420px]" : "max-h-[560px]")} aria-live={paused ? "off" : "polite"}>
        {visibleRows.length ? (
          <table className="w-full min-w-[860px] text-left text-sm" aria-label="Live event feed">
            <thead className="sticky top-0 border-b border-white/10 bg-slate-950 text-xs uppercase tracking-[0.16em] text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Timestamp</th>
                <th scope="col" className="px-4 py-3">Workflow</th>
                <th scope="col" className="px-4 py-3">Source</th>
                <th scope="col" className="px-4 py-3">Severity</th>
                <th scope="col" className="px-4 py-3">Event Type</th>
                <th scope="col" className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {visibleRows.map((event) => (
                <tr key={event.id}>
                  <td className="px-4 py-3 font-mono text-xs text-slate-400">{event.timestamp}</td>
                  <th scope="row" className="px-4 py-3 font-medium text-white">{event.workflow}</th>
                  <td className="px-4 py-3 text-slate-300">{event.source}</td>
                  <td className="px-4 py-3"><span className={clsx("rounded-md border px-2 py-1 text-xs", event.severity === "error" ? "border-rose-400/30 bg-rose-400/10 text-rose-200" : event.severity === "warn" ? "border-amber-400/25 bg-amber-400/10 text-amber-200" : "border-cyan-400/20 bg-cyan-400/10 text-cyan-200")}>{event.severity}</span></td>
                  <td className="px-4 py-3 text-slate-300">{event.eventType}</td>
                  <td className="px-4 py-3"><span className={clsx("rounded-md border px-2 py-1 text-xs capitalize", statusClass(event.status))}>{event.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-4"><EmptyState title="No events in this feed" detail="Resume the stream or clear filters to continue monitoring workflow activity." /></div>
        )}
      </div>
    </section>
  );
}
