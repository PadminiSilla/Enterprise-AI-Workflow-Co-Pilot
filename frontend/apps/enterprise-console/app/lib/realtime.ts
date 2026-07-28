"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppStore } from "./store";
import { getBffWebSocketUrl } from "../services/bff-api";

export function useRealtimeUpdates() {
  const addNotification = useAppStore((state) => state.addNotification);
  const queryClient = useQueryClient();

  useEffect(() => {
    const wsUrl = getBffWebSocketUrl() ?? process.env.NEXT_PUBLIC_WS_URL ?? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/realtime`;
    const socket = new WebSocket(wsUrl);

    socket.addEventListener("open", () => {
      addNotification({
        id: "startup",
        message: "Realtime channel connected.",
        timestamp: new Date().toLocaleTimeString()
      });
    });

    socket.addEventListener("message", (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.type === "workspace.snapshot") {
          void queryClient.invalidateQueries({ queryKey: ["platform-snapshot"] });
          void queryClient.invalidateQueries({ queryKey: ["workspace-management"] });
        }
        if (["workflow.updated", "execution.updated", "runtime.status", "agent.health", "event.bus", "collaboration.updated"].includes(payload.type)) {
          void queryClient.invalidateQueries({ queryKey: ["platform-snapshot"] });
          void queryClient.invalidateQueries({ queryKey: ["platform-runtime"] });
          void queryClient.invalidateQueries({ queryKey: ["observability-snapshot"] });
        }
        addNotification({
          id: `msg-${Date.now()}`,
          message: payload.message ?? `Realtime update: ${payload.type ?? "platform event"}.`,
          timestamp: new Date().toLocaleTimeString()
        });
      } catch {
        addNotification({
          id: `msg-${Date.now()}`,
          message: event.data.toString(),
          timestamp: new Date().toLocaleTimeString()
        });
      }
    });

    socket.addEventListener("close", () => {
      addNotification({
        id: `closed-${Date.now()}`,
        message: "Realtime channel disconnected.",
        timestamp: new Date().toLocaleTimeString()
      });
    });

    return () => {
      socket.close();
    };
  }, [addNotification, queryClient]);
}
