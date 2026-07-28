"use client";

import { useEffect } from "react";
import { sampleEvents } from "../lib/observability-sample";
import { useObservabilityStore } from "../store/observability-store";
import { createObservabilitySocket, type ObservabilitySocketMessage } from "../websocket/observability-socket";

export function useObservabilitySocket() {
  const tenantId = useObservabilityStore((state) => state.tenantId);
  const ingestEvent = useObservabilityStore((state) => state.ingestEvent);
  const upsertExecution = useObservabilityStore((state) => state.upsertExecution);
  const upsertAgent = useObservabilityStore((state) => state.upsertAgent);
  const setConnectionState = useObservabilityStore((state) => state.setConnectionState);

  useEffect(() => {
    setConnectionState("connecting");
    const socket = createObservabilitySocket(tenantId);

    if (!socket) {
      setConnectionState("closed");
      const interval = window.setInterval(() => {
        const event = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
        ingestEvent({ ...event, id: `${event.id}-${Date.now()}`, timestamp: new Date().toISOString() });
      }, 7000);
      return () => window.clearInterval(interval);
    }

    socket.onopen = () => setConnectionState("open");
    socket.onclose = () => setConnectionState("closed");
    socket.onerror = () => setConnectionState("error");
    socket.onmessage = (message) => {
      const parsed = JSON.parse(message.data) as ObservabilitySocketMessage;
      if (parsed.type === "event") ingestEvent(parsed.payload);
      if (parsed.type === "execution") upsertExecution(parsed.payload);
      if (parsed.type === "agent") upsertAgent(parsed.payload);
    };

    return () => socket.close();
  }, [ingestEvent, setConnectionState, tenantId, upsertAgent, upsertExecution]);
}
