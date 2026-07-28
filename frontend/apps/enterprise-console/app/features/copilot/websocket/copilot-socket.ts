"use client";

import type { CopilotMessage, CopilotMode } from "../types";

export type CopilotSocketEvent =
  | { type: "copilot.message"; payload: CopilotMessage }
  | { type: "copilot.suggestion"; payload: { mode: CopilotMode; content: string; severity: "info" | "warn" | "critical" } }
  | { type: "copilot.session.shared"; payload: { sessionId: string; participant: string } };

export function createCopilotSocket(onEvent: (event: CopilotSocketEvent) => void) {
  const url = process.env.NEXT_PUBLIC_COPILOT_WS_URL ?? process.env.NEXT_PUBLIC_PLATFORM_WS_URL;
  if (!url || typeof window === "undefined") return undefined;

  const socket = new WebSocket(url);
  socket.onmessage = (message) => {
    try {
      onEvent(JSON.parse(message.data) as CopilotSocketEvent);
    } catch {
      onEvent({ type: "copilot.suggestion", payload: { mode: "workspace", content: String(message.data), severity: "info" } });
    }
  };
  return socket;
}
