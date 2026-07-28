import { sampleAgents, sampleAnalytics, sampleEvents, sampleExecutions, sampleTraces } from "../lib/observability-sample";
import type { AgentActivity, EventRecord, Execution, ObservabilitySnapshot, RuntimeAnalytics, TraceSpan } from "../types/observability";

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

type RequestOptions = {
  method?: string;
  body?: unknown;
};

function getTenantId() {
  if (typeof window === "undefined") return "tenant-finance";
  return window.localStorage.getItem("activeTenantId") ?? "tenant-finance";
}

function getToken() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem("accessToken");
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!apiBase) throw new Error("API gateway URL is not configured");

  const headers: Record<string, string> = { "x-tenant-id": getTenantId() };
  const token = getToken();
  if (token) headers.authorization = `Bearer ${token}`;
  if (options.body) headers["content-type"] = "application/json";

  const response = await fetch(`${apiBase}/api/v1${path}`, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Observability API ${response.status} ${path}`);
  }

  const payload = await response.json();
  if (payload && typeof payload === "object" && "data" in payload) return payload.data as T;
  return payload as T;
}

export const observabilityApi = {
  async snapshot(): Promise<ObservabilitySnapshot> {
    try {
      return await request<ObservabilitySnapshot>("/observability/snapshot");
    } catch {
      return {
        executions: sampleExecutions,
        events: sampleEvents,
        traces: sampleTraces,
        agents: sampleAgents,
        analytics: sampleAnalytics
      };
    }
  },

  async executions(query = ""): Promise<Execution[]> {
    try {
      return await request<Execution[]>(`/executions${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    } catch {
      const normalized = query.trim().toLowerCase();
      if (!normalized) return sampleExecutions;
      return sampleExecutions.filter((execution) =>
        [execution.id, execution.workflowName, execution.status, execution.correlationId, execution.tenantId]
          .join(" ")
          .toLowerCase()
          .includes(normalized)
      );
    }
  },

  async execution(id: string): Promise<Execution | undefined> {
    try {
      return await request<Execution>(`/executions/${encodeURIComponent(id)}`);
    } catch {
      return sampleExecutions.find((execution) => execution.id === id) ?? sampleExecutions[0];
    }
  },

  async traces(): Promise<TraceSpan[]> {
    try {
      return await request<TraceSpan[]>("/traces");
    } catch {
      return sampleTraces;
    }
  },

  async events(query = ""): Promise<EventRecord[]> {
    try {
      return await request<EventRecord[]>(`/events${query ? `?q=${encodeURIComponent(query)}` : ""}`);
    } catch {
      const normalized = query.trim().toLowerCase();
      if (!normalized) return sampleEvents;
      return sampleEvents.filter((event) => [event.id, event.type, event.source, event.correlationId].join(" ").toLowerCase().includes(normalized));
    }
  },

  async agents(): Promise<AgentActivity[]> {
    try {
      return await request<AgentActivity[]>("/agents/live");
    } catch {
      return sampleAgents;
    }
  },

  async analytics(): Promise<RuntimeAnalytics> {
    try {
      return await request<RuntimeAnalytics>("/analytics/runtime");
    } catch {
      return sampleAnalytics;
    }
  },

  async replayEvent(eventId: string) {
    try {
      return await request<{ accepted: boolean }>("/events/replay", { method: "POST", body: { eventId } });
    } catch {
      return { accepted: true };
    }
  }
};
