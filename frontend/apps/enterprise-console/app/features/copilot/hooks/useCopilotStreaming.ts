"use client";

import { useCallback } from "react";
import { streamCopilotResponse } from "../services/copilot-service";
import { useCopilotStore } from "../store/copilot-store";
import type { CopilotAttachment, CopilotContext, CopilotMention, CopilotMode, CopilotSlashCommand } from "../types";

export function useCopilotStreaming(context: CopilotContext, mode: CopilotMode) {
  const activeSessionId = useCopilotStore((state) => state.activeSessionId);
  const addMessage = useCopilotStore((state) => state.addMessage);
  const updateMessage = useCopilotStore((state) => state.updateMessage);
  const setStreaming = useCopilotStore((state) => state.setStreaming);

  return useCallback(
    async ({
      content,
      attachments,
      slashCommand,
      mentions
    }: {
      content: string;
      attachments: CopilotAttachment[];
      slashCommand?: CopilotSlashCommand;
      mentions: CopilotMention[];
    }) => {
      const createdAt = new Date().toISOString();
      const userMessageId = `msg-${Date.now()}-user`;
      const assistantMessageId = `msg-${Date.now()}-assistant`;
      addMessage(activeSessionId, { id: userMessageId, role: "user", mode, content, createdAt, attachments, slashCommand, mentions });
      addMessage(activeSessionId, {
        id: assistantMessageId,
        role: "assistant",
        mode,
        content: "",
        createdAt,
        agentName: mode === "agents" ? "Multi-agent coordinator" : "Operations Copilot",
        streaming: true,
        mentions
      });
      setStreaming(true);

      let accumulated = "";
      try {
        for await (const chunk of streamCopilotResponse({ sessionId: activeSessionId, message: content, mode, context })) {
          accumulated += chunk;
          updateMessage(activeSessionId, assistantMessageId, { content: accumulated });
        }
      } finally {
        updateMessage(activeSessionId, assistantMessageId, { content: accumulated, streaming: false });
        setStreaming(false);
      }
    },
    [activeSessionId, addMessage, context, mode, setStreaming, updateMessage]
  );
}
