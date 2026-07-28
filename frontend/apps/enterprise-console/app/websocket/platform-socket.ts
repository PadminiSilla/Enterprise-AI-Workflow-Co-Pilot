"use client";

export type PlatformSocketEvent = {
  type: "workflow.updated" | "agent.updated" | "approval.created" | "trace.appended" | "recommendation.created";
  payload: unknown;
  timestamp: string;
};

export function createPlatformSocket(onEvent: (event: PlatformSocketEvent) => void) {
  const base = process.env.NEXT_PUBLIC_PLATFORM_WS_URL;
  if (!base || typeof window === "undefined") return undefined;

  const socket = new WebSocket(base);
  socket.onmessage = (message) => {
    try {
      onEvent(JSON.parse(message.data) as PlatformSocketEvent);
    } catch {
      onEvent({ type: "trace.appended", payload: message.data, timestamp: new Date().toISOString() });
    }
  };
  return socket;
}
