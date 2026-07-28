"use client";

import { Loader2 } from "lucide-react";
import { AgentStatusBoard } from "../../../components/observability/AgentStatusBoard";
import { EventStreamPanel } from "../../../components/observability/EventStreamPanel";
import { ObservabilityHeader } from "../../../components/observability/ObservabilityHeader";
import { useLiveAgents } from "../../../hooks/useObservability";
import { useObservabilityStore } from "../../../store/observability-store";

export default function LiveAgentsPage() {
  const { data: agents = [], isLoading, isError } = useLiveAgents();
  const events = useObservabilityStore((state) => state.events.filter((event) => event.source === "agent-registry-service"));

  return (
    <div className="page-grid">
      <ObservabilityHeader title="Live agent activity" description="Monitor agent heartbeats, queue depth, current assignments, reasoning load and runtime health." />
      {isLoading && <Loader2 className="h-5 w-5 animate-spin text-sky-300" />}
      {isError && <p className="rounded-md border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-100">Agent activity could not be refreshed.</p>}
      <AgentStatusBoard agents={agents} />
      <EventStreamPanel events={events} />
    </div>
  );
}
