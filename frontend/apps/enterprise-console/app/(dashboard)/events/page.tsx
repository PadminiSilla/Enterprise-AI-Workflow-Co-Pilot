"use client";

import { Loader2 } from "lucide-react";
import { EventSearchPanel } from "../../components/observability/EventSearchPanel";
import { EventStreamPanel } from "../../components/observability/EventStreamPanel";
import { ObservabilityHeader } from "../../components/observability/ObservabilityHeader";
import { ReplayController } from "../../components/observability/ReplayController";
import { useEvents } from "../../hooks/useObservability";
import { useObservabilityStore } from "../../store/observability-store";

export default function EventsPage() {
  const search = useObservabilityStore((state) => state.search);
  const { data: events = [], isLoading, isError } = useEvents(search);

  return (
    <div className="page-grid">
      <ObservabilityHeader title="Event stream and replay" description="Search, inspect and replay workflow events emitted by the universal event bus and runtime services." />
      <EventSearchPanel />
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-sky-300" />}
      {isError && <p className="rounded-md border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">Event stream could not be refreshed.</p>}
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <EventStreamPanel events={events} />
        <ReplayController eventCount={events.length} />
      </div>
    </div>
  );
}
