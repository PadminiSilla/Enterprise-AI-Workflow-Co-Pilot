"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, Pause, Play, Radio, Trash2 } from "lucide-react";
import { useEvents } from "../../hooks/useObservability";
import {
  EnterpriseEmptyState,
  FilterBar,
  ProductSurface,
  SeverityBadge,
  StatusBadge,
  SurfaceHeader
} from "../../components/platform/PlatformPrimitives";
import type { EventRecord } from "../../types/observability";

const MAX_VISIBLE = 100;

const SOURCE_LABELS: Record<string, string> = {
  "universal-event-bus-service": "Event Bus",
  "workflow-runtime-engine": "Runtime",
  "agent-registry-service": "Agents",
  "analytics-service": "Analytics"
};

function formatTimestamp(ts: string) {
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return ts;
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return `${Math.round(diff)}s ago`;
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function EventRow({ event }: { event: EventRecord }) {
  return (
    <tr
      className="border-b border-white/[0.06] transition hover:bg-white/[0.025]"
      data-testid="event-row"
    >
      <td className="whitespace-nowrap px-5 py-2.5 tabular-nums text-xs text-slate-500">
        <time dateTime={event.timestamp}>{formatTimestamp(event.timestamp)}</time>
      </td>
      <td className="px-3 py-2.5">
        <span className="inline-flex rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          {SOURCE_LABELS[event.source] ?? event.source}
        </span>
      </td>
      <td className="max-w-[180px] truncate px-3 py-2.5 text-xs text-slate-300">
        {event.executionId ? (
          <span title={event.executionId}>{event.executionId.slice(0, 8)}…</span>
        ) : (
          <span className="text-slate-600">—</span>
        )}
      </td>
      <td className="px-3 py-2.5">
        <SeverityBadge severity={event.severity} />
      </td>
      <td className="px-3 py-2.5 text-xs font-medium text-white">{event.type}</td>
      <td className="px-3 py-2.5">
        <StatusBadge status="info" />
      </td>
    </tr>
  );
}

export function EventStreamMonitor() {
  const [paused, setPaused] = useState(false);
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [buffer, setBuffer] = useState<EventRecord[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch live events — pause by disabling refetch
  const { data: events = [] } = useEvents(search);

  const displayEvents = useMemo(() => {
    let list = paused ? buffer : events;
    if (severityFilter !== "all") {
      list = list.filter((e) => e.severity === severityFilter);
    }
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (e) =>
          e.type.toLowerCase().includes(q) ||
          e.source.toLowerCase().includes(q) ||
          (e.executionId ?? "").toLowerCase().includes(q)
      );
    }
    return list.slice(-MAX_VISIBLE).reverse();
  }, [paused, buffer, events, severityFilter, search]);

  const handlePause = useCallback(() => {
    if (!paused) {
      setBuffer(events);
    }
    setPaused((p) => !p);
  }, [paused, events]);

  const handleClear = useCallback(() => {
    setBuffer([]);
    setPaused(false);
  }, []);

  const bufferedCount = paused ? Math.max(0, events.length - buffer.length) : 0;

  useEffect(() => {
    if (paused || !scrollRef.current) return;
    scrollRef.current.scrollTop = 0;
  }, [displayEvents.length, paused]);

  return (
    <ProductSurface data-testid="event-stream-monitor">
      <SurfaceHeader
        title="Live Event Stream"
        eyebrow="Event bus monitor"
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePause}
              aria-pressed={paused}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
              aria-label={paused ? "Resume event stream" : "Pause event stream"}
            >
              {paused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  Pause
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-rose-400/10 hover:text-rose-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
              aria-label="Clear event stream"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>
        }
      />

      {/* Paused banner */}
      {paused ? (
        <div
          className="flex items-center gap-2 border-b border-amber-400/20 bg-amber-400/10 px-5 py-2 text-xs text-amber-300"
          role="alert"
          aria-live="polite"
        >
          <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Feed paused.
            {bufferedCount > 0 ? ` ${bufferedCount} new event${bufferedCount !== 1 ? "s" : ""} buffered.` : ""}
          </span>
        </div>
      ) : null}

      <FilterBar
        search={search}
        onSearch={setSearch}
        filters={["all", "debug", "info", "warn", "error"]}
        active={severityFilter}
        onFilter={setSeverityFilter}
        placeholder="Search events…"
      />

      {displayEvents.length === 0 ? (
        <div className="p-5">
          <EnterpriseEmptyState
            icon={Radio}
            title="No events in stream"
            description="Events will appear here in real time as workflows execute and agents process tasks."
            primaryAction={{ label: "Trigger a Workflow", onClick: () => {} }}
            secondaryAction={{ label: "Adjust Filters", onClick: () => setSeverityFilter("all") }}
          />
        </div>
      ) : (
        <div
          ref={scrollRef}
          className="max-h-[520px] overflow-y-auto"
          role="log"
          aria-label="Event stream"
          aria-live="polite"
          aria-relevant="additions"
        >
          <table className="w-full min-w-[700px] border-collapse text-sm" role="table">
            <thead className="sticky top-0 z-10 border-b border-white/10 bg-zinc-950/95 backdrop-blur">
              <tr>
                <th scope="col" className="px-5 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Timestamp</th>
                <th scope="col" className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Source</th>
                <th scope="col" className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Workflow</th>
                <th scope="col" className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Severity</th>
                <th scope="col" className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Event Type</th>
                <th scope="col" className="px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody>
              {displayEvents.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </tbody>
          </table>
          {displayEvents.length >= MAX_VISIBLE ? (
            <p className="py-3 text-center text-xs text-slate-600">
              Showing latest {MAX_VISIBLE} events
            </p>
          ) : null}
        </div>
      )}

      {/* Live indicator */}
      {!paused ? (
        <div className="flex items-center gap-2 border-t border-white/10 px-5 py-2.5 text-xs text-slate-500">
          <Activity className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
          <span>Live · auto-refreshing every 15 s</span>
        </div>
      ) : null}
    </ProductSurface>
  );
}
