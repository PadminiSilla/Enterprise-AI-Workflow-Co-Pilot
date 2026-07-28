"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";
import { createCopilotSocket } from "../websocket/copilot-socket";
import { useCopilotStore } from "../store/copilot-store";

export function useCopilotSocket() {
  const activeSessionId = useCopilotStore((state) => state.activeSessionId);
  const addMessage = useCopilotStore((state) => state.addMessage);

  useEffect(() => {
    const socket = createCopilotSocket((event) => {
      if (event.type === "copilot.message") addMessage(activeSessionId, event.payload);
      if (event.type === "copilot.suggestion") toast(event.payload.content);
      if (event.type === "copilot.session.shared") toast(`${event.payload.participant} joined the AI session`);
    });
    return () => socket?.close();
  }, [activeSessionId, addMessage]);
}
