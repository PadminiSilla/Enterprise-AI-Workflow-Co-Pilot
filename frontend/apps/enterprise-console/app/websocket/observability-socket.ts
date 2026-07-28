import type { AgentActivity, EventRecord, Execution } from "../types/observability";

export type ObservabilitySocketMessage =
  | { type: "event"; payload: EventRecord }
  | { type: "execution"; payload: Execution }
  | { type: "agent"; payload: AgentActivity }
  | { type: "heartbeat"; payload: { timestamp: string } };

export function createObservabilitySocket(tenantId: string) {
  const configured = process.env.NEXT_PUBLIC_OBSERVABILITY_WS_URL;
  if (!configured || typeof window === "undefined") return null;

  const url = new URL(configured);
  url.searchParams.set("tenantId", tenantId);
  return new WebSocket(url.toString());
}
