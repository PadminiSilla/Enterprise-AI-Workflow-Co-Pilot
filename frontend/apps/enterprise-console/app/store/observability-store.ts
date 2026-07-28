import { create } from "zustand";
import type { AgentActivity, EventRecord, Execution, ReplayState, RuntimeAnalytics, TraceSpan } from "../types/observability";

type ObservabilityState = {
  tenantId: string;
  selectedExecutionId?: string;
  selectedCorrelationId?: string;
  search: string;
  connectionState: "connecting" | "open" | "closed" | "error";
  replay: ReplayState;
  executions: Execution[];
  events: EventRecord[];
  traces: TraceSpan[];
  agents: AgentActivity[];
  analytics?: RuntimeAnalytics;
  setTenant: (tenantId: string) => void;
  setSearch: (search: string) => void;
  selectExecution: (executionId?: string) => void;
  selectCorrelation: (correlationId?: string) => void;
  setConnectionState: (connectionState: ObservabilityState["connectionState"]) => void;
  hydrate: (payload: Partial<Pick<ObservabilityState, "executions" | "events" | "traces" | "agents" | "analytics">>) => void;
  ingestEvent: (event: EventRecord) => void;
  upsertExecution: (execution: Execution) => void;
  upsertAgent: (agent: AgentActivity) => void;
  setReplay: (replay: Partial<ReplayState>) => void;
};

export const useObservabilityStore = create<ObservabilityState>((set) => ({
  tenantId: "tenant-finance",
  search: "",
  connectionState: "closed",
  replay: { isPlaying: false, cursor: 0, speed: 1 },
  executions: [],
  events: [],
  traces: [],
  agents: [],
  setTenant: (tenantId) => set({ tenantId }),
  setSearch: (search) => set({ search }),
  selectExecution: (selectedExecutionId) => set({ selectedExecutionId }),
  selectCorrelation: (selectedCorrelationId) => set({ selectedCorrelationId }),
  setConnectionState: (connectionState) => set({ connectionState }),
  hydrate: (payload) => set((state) => ({ ...state, ...payload })),
  ingestEvent: (event) =>
    set((state) => ({
      events: [event, ...state.events.filter((item) => item.id !== event.id)].slice(0, 250),
      selectedCorrelationId: state.selectedCorrelationId ?? event.correlationId
    })),
  upsertExecution: (execution) =>
    set((state) => ({
      executions: [execution, ...state.executions.filter((item) => item.id !== execution.id)]
    })),
  upsertAgent: (agent) =>
    set((state) => ({
      agents: [agent, ...state.agents.filter((item) => item.id !== agent.id)]
    })),
  setReplay: (replay) => set((state) => ({ replay: { ...state.replay, ...replay } }))
}));
