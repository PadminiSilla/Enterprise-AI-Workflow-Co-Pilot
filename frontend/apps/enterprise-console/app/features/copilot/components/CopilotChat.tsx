"use client";

import { useCallback, useMemo, useState } from "react";
import { MessageSquareText, Users } from "lucide-react";
import { ConversationMessage } from "./ConversationMessage";
import { PromptComposer } from "./PromptComposer";
import { PromptSuggestions } from "./PromptSuggestions";
import { TypingIndicator } from "./TypingIndicator";
import { ScrollToBottomFab } from "./ScrollToBottomFab";
import { useCopilotStore } from "../store/copilot-store";
import { useCopilotStreaming } from "../hooks/useCopilotStreaming";
import { useScrollToBottom } from "../hooks/useScrollToBottom";
import type { CopilotContext, CopilotMessage, CopilotMode } from "../types";

const BATCH_SIZE = 30;

export function CopilotChat({ context, mode }: { context: CopilotContext; mode: CopilotMode }) {
  const activeSessionId = useCopilotStore((state) => state.activeSessionId);
  const messages = useCopilotStore((state) => state.messages[activeSessionId] ?? []);
  const input = useCopilotStore((state) => state.input);
  const setInput = useCopilotStore((state) => state.setInput);
  const isStreaming = useCopilotStore((state) => state.isStreaming);
  const updateMessage = useCopilotStore((state) => state.updateMessage);
  const send = useCopilotStreaming(context, mode);

  const { scrollRef, sentinelRef, isAtBottom, scrollToBottom } = useScrollToBottom();

  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [loadingEarlier, setLoadingEarlier] = useState(false);

  const visibleMessages = useMemo(() => messages.slice(-visibleCount), [messages, visibleCount]);

  async function handleSubmit(payload: Parameters<typeof send>[0]) {
    if (!payload.content.trim() || isStreaming) return;
    setInput("");
    setLiveAnnouncement("Assistant response streaming.");
    await send(payload);
    setLiveAnnouncement("Assistant response completed.");
    scrollToBottom();
  }

  const handleCopy = useCallback(
    async (message: CopilotMessage) => {
      await navigator.clipboard.writeText(message.content);
    },
    []
  );

  const handleRegenerate = useCallback(
    (message: CopilotMessage) => {
      const messageIndex = messages.findIndex((item) => item.id === message.id);
      const previousUserMessage = [...messages.slice(0, messageIndex)]
        .reverse()
        .find((item) => item.role === "user");
      if (!previousUserMessage) return;
      setInput(previousUserMessage.content);
      void send({
        content: previousUserMessage.content,
        attachments: previousUserMessage.attachments ?? [],
        slashCommand: previousUserMessage.slashCommand,
        mentions: previousUserMessage.mentions ?? []
      });
    },
    [messages, setInput, send]
  );


  const handleFeedback = useCallback(
    (message: CopilotMessage, sentiment: "like" | "dislike") => {
      updateMessage(activeSessionId, message.id, {
        liked: sentiment === "like",
        disliked: sentiment === "dislike"
      });
    },
    [activeSessionId, updateMessage]
  );

  async function handleLoadEarlier() {
    setLoadingEarlier(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 120));
    setVisibleCount((current) => current + BATCH_SIZE);
    setLoadingEarlier(false);
  }

  return (
    <section
      className="flex min-h-[calc(100vh-220px)] flex-col rounded-lg border border-white/10 bg-zinc-950/70 shadow-sm shadow-black/20"
      aria-label="Copilot chat"
      data-testid="copilot-chat"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-300">
            Streaming AI operations
          </p>
          <h2 className="text-base font-semibold text-white">Copilot Chat</h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300">
          <Users className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          Shared session
        </div>
      </div>

      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <div className="relative flex-1">
        <div
          ref={scrollRef}
          className="h-full overflow-y-auto scroll-smooth p-4"
          role="log"
          aria-label="Conversation messages"
          aria-live="polite"
          aria-relevant="additions text"
        >
          {messages.length === 0 ? (
            <div className="flex h-full min-h-[420px] items-center justify-center">
              <div className="max-w-3xl p-4 text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-200 ring-1 ring-cyan-400/20">
                  <MessageSquareText className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-white">
                  Start an operational copilot session
                </h3>
                <p className="mt-2 text-sm text-slate-400">
                  Ask the enterprise copilot to generate workflows, investigate runtime state,
                  search memory, optimize deployments, analyze logs, or build specialist agents.
                </p>
                <div className="mt-4 text-left" data-testid="suggested-prompts-empty">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Try one
                  </p>
                  <PromptSuggestions mode={mode} onSelect={setInput} />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {messages.length > visibleMessages.length ? (
                <button
                  type="button"
                  onClick={() => void handleLoadEarlier()}
                  disabled={loadingEarlier}
                  className="mx-auto flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10 disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
                  aria-label="Load earlier messages"
                >
                  {loadingEarlier ? (
                    <span
                      className="h-3 w-3 rounded-full border border-current border-t-transparent"
                      style={{ animation: "spin 0.7s linear infinite" }}
                      aria-hidden="true"
                    />
                  ) : null}
                  {loadingEarlier ? "Loading..." : "Load earlier messages"}
                </button>
              ) : null}

              {visibleMessages.map((message) => (
                <ConversationMessage
                  key={message.id}
                  message={message}
                  onCopy={handleCopy}
                  onRegenerate={handleRegenerate}
                  onFeedback={handleFeedback}
                />
              ))}

              {isStreaming ? <TypingIndicator /> : null}

              <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />
            </div>
          )}
        </div>

        {!isAtBottom && messages.length > 0 ? (
          <ScrollToBottomFab onClick={scrollToBottom} />
        ) : null}
      </div>

      <div className="sticky bottom-0 space-y-3 border-t border-white/10 bg-zinc-950/95 p-4 backdrop-blur">
        {messages.length > 0 ? <PromptSuggestions mode={mode} onSelect={setInput} /> : null}
        <PromptComposer value={input} onChange={setInput} onSubmit={handleSubmit} disabled={isStreaming} />
        <p id="copilot-chat-hint" className="text-xs text-slate-500">
          Tip: Use slash commands for task intent,{" "}
          <span className="font-medium text-slate-300">@mentions</span> for specialist agents, and
          attachments for context-rich requests.
        </p>
      </div>
    </section>
  );
}
