import { useQuery } from "@tanstack/react-query";
import { observabilityApi } from "../services/observability-api";
import { useObservabilityStore } from "../store/observability-store";

export function useObservabilitySnapshot() {
  const hydrate = useObservabilityStore((state) => state.hydrate);

  return useQuery({
    queryKey: ["observability", "snapshot"],
    queryFn: async () => {
      const snapshot = await observabilityApi.snapshot();
      hydrate(snapshot);
      return snapshot;
    },
    staleTime: 5000,
    refetchInterval: 30000
  });
}

export function useExecutions(query = "") {
  const hydrate = useObservabilityStore((state) => state.hydrate);
  return useQuery({
    queryKey: ["executions", query],
    queryFn: async () => {
      const executions = await observabilityApi.executions(query);
      hydrate({ executions });
      return executions;
    },
    staleTime: 5000
  });
}

export function useExecution(id: string) {
  const upsertExecution = useObservabilityStore((state) => state.upsertExecution);
  return useQuery({
    queryKey: ["execution", id],
    queryFn: async () => {
      const execution = await observabilityApi.execution(id);
      if (execution) upsertExecution(execution);
      return execution;
    },
    staleTime: 3000
  });
}

export function useEvents(query = "") {
  const hydrate = useObservabilityStore((state) => state.hydrate);
  return useQuery({
    queryKey: ["events", query],
    queryFn: async () => {
      const events = await observabilityApi.events(query);
      hydrate({ events });
      return events;
    },
    staleTime: 3000,
    refetchInterval: 15000
  });
}

export function useTraces() {
  const hydrate = useObservabilityStore((state) => state.hydrate);
  return useQuery({
    queryKey: ["traces"],
    queryFn: async () => {
      const traces = await observabilityApi.traces();
      hydrate({ traces });
      return traces;
    },
    staleTime: 5000
  });
}

export function useLiveAgents() {
  const hydrate = useObservabilityStore((state) => state.hydrate);
  return useQuery({
    queryKey: ["agents", "live"],
    queryFn: async () => {
      const agents = await observabilityApi.agents();
      hydrate({ agents });
      return agents;
    },
    staleTime: 3000,
    refetchInterval: 10000
  });
}

export function useRuntimeAnalytics() {
  const hydrate = useObservabilityStore((state) => state.hydrate);
  return useQuery({
    queryKey: ["analytics", "runtime"],
    queryFn: async () => {
      const analytics = await observabilityApi.analytics();
      hydrate({ analytics });
      return analytics;
    },
    staleTime: 10000,
    refetchInterval: 20000
  });
}
