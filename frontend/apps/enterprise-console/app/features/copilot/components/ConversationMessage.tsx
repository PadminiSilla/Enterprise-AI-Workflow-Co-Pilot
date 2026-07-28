"use client";

import { memo, useState } from "react";
import { Check, Copy, GitBranch, ThumbsDown, ThumbsUp, RefreshCcw, Sparkles } from "lucide-react";
import { StreamingResponseRenderer } from "./StreamingResponseRenderer";
import { MessageAvatar } from "./MessageAvatar";
import { AttachmentList } from "./AttachmentPreview";
import type { CopilotMessage } from "../types";

function formatMessageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
}

// Toolbar button used for message actions.
function ToolbarButton({
  onClick,
  label,
  title,
  children,
  active = false,
  activeClass = ""
}: {
  onClick: () => void;
  label: string;
  title: string;
  children: React.ReactNode;
  active?: boolean;
  activeClass?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={title}
      className={[
        "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition",
        "hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400",
        active
          ? `${activeClass} border-current`
          : "border-white/10 text-slate-300"
      ].join(" ")}
    >
      {children}
    </button>
  );
}

export const ConversationMessage = memo(function ConversationMessage({
  message,
  onCopy,
  onRegenerate,
  onFeedback
}: {
  message: CopilotMessage;
  onCopy: (message: CopilotMessage) => Promise<void>;
  onRegenerate: (message: CopilotMessage) => void;
  onFeedback: (message: CopilotMessage, sentiment: "like" | "dislike") => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showReasoning, setShowReasoning] = useState(false);
  const [showTrace, setShowTrace] = useState(false);

  const isUser = message.role === "user";
  const displayName = message.agentName ?? message.role;
  const formattedTime = formatMessageTime(message.createdAt);

  async function handleCopy() {
    await onCopy(message);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <article
      className={[
        "group max-w-4xl rounded-2xl border p-4 transition-all",
        isUser
          ? "ml-auto border-cyan-300/20 bg-cyan-300/10"
          : "border-white/10 bg-neutral-900"
      ].join(" ")}
      aria-label={`${displayName} message at ${formattedTime}`}
      data-testid="conversation-message"
      data-role={message.role}
    >
      {/* Message header: avatar + name + time + badges */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageAvatar role={message.role} agentName={message.agentName} />
          <div className="min-w-0">
            <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              {displayName}
            </span>
            {formattedTime ? (
              <time
                dateTime={message.createdAt}
                className="block text-[10px] tabular-nums text-slate-600"
              >
                {formattedTime}
              </time>
            ) : null}
          </div>
        </div>

        {/* Slash command + mention badges */}
        <div className="flex flex-wrap items-center gap-2">
          {message.slashCommand ? (
            <span className="rounded-lg border border-white/10 px-2 py-0.5 text-xs text-slate-300">
              {message.slashCommand}
            </span>
          ) : null}
          {message.mentions?.map((mention) => (
            <span
              key={mention}
              className="rounded-lg border border-violet-300/20 bg-violet-300/10 px-2 py-0.5 text-xs text-violet-200"
            >
              {mention}
            </span>
          ))}
        </div>
      </div>

      {/* Attachments (read-only) */}
      {message.attachments?.length ? (
        <div className="mb-3">
          <AttachmentList attachments={message.attachments} />
        </div>
      ) : null}

      {/* Content */}
      <StreamingResponseRenderer content={message.content} streaming={message.streaming} />

      {/* Toolbar visible on hover/focus-within, always reachable via keyboard. */}
      {!isUser ? (
        <div
          className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
          role="toolbar"
          aria-label={`Actions for ${displayName} message`}
        >
          <ToolbarButton
            onClick={() => void handleCopy()}
            label={copied ? "Copied to clipboard" : "Copy message"}
            title="Copy (C)"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-300" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? "Copied" : "Copy"}</span>
          </ToolbarButton>

          <ToolbarButton
            onClick={() => onRegenerate(message)}
            label="Regenerate response"
            title="Regenerate (R)"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            <span>Regenerate</span>
          </ToolbarButton>

          <ToolbarButton
            onClick={() => onFeedback(message, "like")}
            label={message.liked ? "Remove like" : "Like response"}
            title="Like"
            active={!!message.liked}
            activeClass="text-emerald-300"
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            <span>Like</span>
          </ToolbarButton>

          <ToolbarButton
            onClick={() => onFeedback(message, "dislike")}
            label={message.disliked ? "Remove dislike" : "Dislike response"}
            title="Dislike"
            active={!!message.disliked}
            activeClass="text-rose-300"
          >
            <ThumbsDown className="h-3.5 w-3.5" />
            <span>Dislike</span>
          </ToolbarButton>

          <ToolbarButton
            onClick={() => setShowReasoning((v) => !v)}
            label={showReasoning ? "Hide reasoning" : "View reasoning"}
            title="View reasoning"
            active={showReasoning}
            activeClass="text-cyan-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Reasoning</span>
          </ToolbarButton>

          <ToolbarButton
            onClick={() => setShowTrace((v) => !v)}
            label={showTrace ? "Hide execution trace" : "View execution trace"}
            title="View execution trace"
            active={showTrace}
            activeClass="text-violet-300"
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Trace</span>
          </ToolbarButton>
        </div>
      ) : null}

      {/* Reasoning panel */}
      {showReasoning ? (
        <div
          className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-sm text-slate-300 animate-in fade-in slide-in-from-top-1 duration-150"
          role="region"
          aria-label="Reasoning summary"
        >
          <p className="font-medium text-white">Reasoning summary</p>
          <p className="mt-1 text-slate-400">
            The response was shaped from the current copilot mode, selected mentions, attached
            context, and the latest workflow operations signals available in this session.
          </p>
        </div>
      ) : null}

      {/* Execution trace panel */}
      {showTrace ? (
        <div
          className="mt-3 rounded-xl border border-dashed border-white/10 bg-black/20 p-3 text-sm text-slate-300 animate-in fade-in slide-in-from-top-1 duration-150"
          role="region"
          aria-label="Execution trace"
        >
          <p className="font-medium text-white">Execution trace</p>
          <p className="mt-1 text-slate-400">
            Trace view is scoped to this local session: message id {message.id}, role {message.role},
            mode {message.mode}, created at {formattedTime || "unknown time"}.
          </p>
        </div>
      ) : null}
    </article>
  );
});
