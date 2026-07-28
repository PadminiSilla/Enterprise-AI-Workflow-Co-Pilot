"use client";

import { type ChangeEvent, type DragEvent, type KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import { AtSign, Command, Paperclip, Send, X } from "lucide-react";
import { AttachmentList } from "./AttachmentPreview";
import type { CopilotAttachment, CopilotMention, CopilotSlashCommand } from "../types";

const MAX_CHARACTERS = 4000;
const WARN_THRESHOLD = 0.8;
const DANGER_THRESHOLD = 0.95;

const slashCommands: Array<{ value: CopilotSlashCommand; label: string; description: string }> = [
  { value: "/workflow", label: "Workflow", description: "Draft or refine workflow orchestration prompts." },
  { value: "/agent", label: "Agent", description: "Target a specialist agent coordination request." },
  { value: "/memory", label: "Memory", description: "Search or recall governance and execution context." },
  { value: "/runtime", label: "Runtime", description: "Focus on runtime state, traces, and operations." },
  { value: "/search", label: "Search", description: "Search docs, memory, and prior conversations." },
  { value: "/help", label: "Help", description: "Show available prompt patterns and shortcuts." }
];

const mentions: Array<{ value: CopilotMention; label: string; description: string }> = [
  { value: "@Runtime", label: "Runtime", description: "Execution state, traces, and runtime actions." },
  { value: "@Security", label: "Security", description: "Policies, approvals, and governance review." },
  { value: "@Planner", label: "Planner", description: "Workflow planning and orchestration design." },
  { value: "@Memory", label: "Memory", description: "Semantic recall and prior knowledge lookups." },
  { value: "@Policy", label: "Policy", description: "Compliance rules and approval constraints." }
];

type ComposerPayload = {
  content: string;
  attachments: CopilotAttachment[];
  slashCommand?: CopilotSlashCommand;
  mentions: CopilotMention[];
};

function CharacterCounter({ length, max }: { length: number; max: number }) {
  const ratio = length / max;
  const colorClass =
    ratio >= DANGER_THRESHOLD
      ? "text-rose-400"
      : ratio >= WARN_THRESHOLD
        ? "text-amber-400"
        : "text-slate-500";
  return (
    <span
      id="copilot-composer-status"
      aria-live="polite"
      aria-atomic="true"
      className={`text-xs tabular-nums transition-colors ${colorClass}`}
    >
      {length}/{max}
    </span>
  );
}

export function PromptComposer({
  value,
  onChange,
  onSubmit,
  disabled
}: {
  value: string;
  onChange: (next: string) => void;
  onSubmit: (payload: ComposerPayload) => Promise<void>;
  disabled: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [attachments, setAttachments] = useState<CopilotAttachment[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const node = textareaRef.current;
    if (!node) return;
    node.style.height = "0px";
    node.style.height = `${Math.min(node.scrollHeight, 240)}px`;
  }, [value]);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const active = menu.querySelector<HTMLElement>('[aria-selected="true"]');
    active?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  const slashMatch = useMemo(() => value.match(/(?:^|\s)(\/[a-z]*)$/i), [value]);
  const mentionMatch = useMemo(() => value.match(/(?:^|\s)(@[a-z]*)$/i), [value]);
  const activeQuery = slashMatch?.[1] ?? mentionMatch?.[1] ?? "";
  const menuType = slashMatch ? "command" : mentionMatch ? "mention" : null;

  const menuItems = useMemo(() => {
    if (menuType === "command") {
      return slashCommands.filter((item) =>
        item.value.startsWith(activeQuery.toLowerCase() as CopilotSlashCommand)
      );
    }
    if (menuType === "mention") {
      return mentions.filter((item) =>
        item.value.toLowerCase().startsWith(activeQuery.toLowerCase())
      );
    }
    return [];
  }, [activeQuery, menuType]);

  useEffect(() => setActiveIndex(0), [activeQuery, menuType]);

  const selectedSlashCommand = useMemo(
    () => slashCommands.find((item) => value.includes(item.value))?.value,
    [value]
  );
  const selectedMentions = useMemo(
    () => mentions.filter((item) => value.includes(item.value)).map((item) => item.value),
    [value]
  );

  function updateValue(next: string) {
    onChange(next.slice(0, MAX_CHARACTERS));
  }

  function insertToken(token: string) {
    const source = slashMatch?.[1] ?? mentionMatch?.[1];
    if (!source) return;
    const next = value.replace(
      new RegExp(`${source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`),
      `${token} `
    );
    updateValue(next);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  function normalizeFiles(files: FileList | null) {
    if (!files?.length) return;
    const next = Array.from(files).map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      size: file.size,
      type: file.type || "application/octet-stream"
    }));
    setAttachments((current) => {
      const known = new Set(current.map((item) => item.id));
      return [...current, ...next.filter((item) => !known.has(item.id))];
    });
  }

  async function handleSubmit() {
    const content = value.trim();
    if (!content || disabled) return;
    await onSubmit({
      content,
      attachments,
      slashCommand: selectedSlashCommand,
      mentions: selectedMentions
    });
    setAttachments([]);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (menuItems.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((current) => (current + 1) % menuItems.length);
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((current) => (current - 1 + menuItems.length) % menuItems.length);
        return;
      }
      if (event.key === "Tab" || event.key === "Enter") {
        event.preventDefault();
        insertToken(menuItems[activeIndex]?.value ?? "");
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        updateValue(value.slice(0, value.length - activeQuery.length));
        return;
      }
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSubmit();
    }
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragActive(false);
    normalizeFiles(event.dataTransfer.files);
  }

  function onInputChange(event: ChangeEvent<HTMLTextAreaElement>) {
    updateValue(event.target.value);
  }

  const isNearLimit = value.length >= MAX_CHARACTERS * WARN_THRESHOLD;

  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-neutral-950/90 p-3 shadow-sm shadow-black/20">
      {selectedSlashCommand || selectedMentions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5" aria-label="Active commands and mentions">
          {selectedSlashCommand ? (
            <span className="inline-flex items-center gap-1 rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-2 py-0.5 text-xs font-medium text-cyan-200">
              <Command className="h-3 w-3" />
              {selectedSlashCommand}
              <button
                type="button"
                onClick={() => updateValue(value.replace(selectedSlashCommand, "").trim())}
                className="ml-0.5 rounded-full p-0.5 hover:bg-white/10"
                aria-label={`Remove command ${selectedSlashCommand}`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ) : null}
          {selectedMentions.map((mention) => (
            <span
              key={mention}
              className="inline-flex items-center gap-1 rounded-lg border border-violet-300/30 bg-violet-300/10 px-2 py-0.5 text-xs font-medium text-violet-200"
            >
              <AtSign className="h-3 w-3" />
              {mention.slice(1)}
              <button
                type="button"
                onClick={() => updateValue(value.replace(mention, "").trim())}
                className="ml-0.5 rounded-full p-0.5 hover:bg-white/10"
                aria-label={`Remove mention ${mention}`}
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <AttachmentList
        attachments={attachments}
        onRemove={(id) => setAttachments((current) => current.filter((item) => item.id !== id))}
      />

      <div className="relative">
        <label
          className={[
            "block rounded-2xl border p-3 transition-all duration-150",
            dragActive
              ? "border-cyan-300/70 bg-cyan-300/10 ring-1 ring-cyan-300/40"
              : isNearLimit
                ? "border-amber-400/30 bg-zinc-950"
                : "border-white/10 bg-zinc-950",
            disabled ? "opacity-70" : ""
          ].join(" ")}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
            setDragActive(false);
          }}
          onDrop={onDrop}
        >
          <span className="sr-only">Prompt composer</span>

          {dragActive ? (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl"
              aria-hidden="true"
            >
              <span className="text-sm font-medium text-cyan-300">Drop files to attach</span>
            </div>
          ) : null}

          <textarea
            ref={textareaRef}
            id="copilot-prompt-input"
            value={value}
            onChange={onInputChange}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            rows={1}
            maxLength={MAX_CHARACTERS}
            placeholder="Message the Enterprise AI copilot. Use / for commands, @ for agents, Shift+Enter for a newline."
            className="max-h-60 min-h-[48px] w-full resize-none border-0 bg-transparent text-sm text-white outline-none placeholder:text-slate-500 disabled:cursor-not-allowed"
            aria-label="Compose a message"
            aria-describedby="copilot-composer-hint copilot-composer-status"
            aria-expanded={menuItems.length > 0}
            aria-haspopup={menuItems.length > 0 ? "listbox" : undefined}
            aria-controls={menuItems.length > 0 ? "copilot-composer-menu" : undefined}
            aria-autocomplete={menuType ? "list" : "none"}
          />
        </label>

        {menuItems.length > 0 ? (
          <div
            ref={menuRef}
            id="copilot-composer-menu"
            role="listbox"
            aria-label={menuType === "command" ? "Slash command suggestions" : "Agent mention suggestions"}
            className="absolute inset-x-0 top-full z-20 mt-2 max-h-56 overflow-y-auto rounded-2xl border border-white/10 bg-neutral-950/95 p-2 shadow-2xl shadow-black/40"
          >
            {menuItems.map((item, index) => (
              <button
                key={item.value}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onClick={() => insertToken(item.value)}
                className={[
                  "flex w-full items-start gap-3 rounded-xl px-3 py-2 text-left transition",
                  index === activeIndex
                    ? "bg-cyan-300/10 text-cyan-50"
                    : "text-slate-300 hover:bg-white/10"
                ].join(" ")}
              >
                <span className="mt-0.5 text-cyan-300">
                  {menuType === "command" ? (
                    <Command className="h-4 w-4" />
                  ) : (
                    <AtSign className="h-4 w-4" />
                  )}
                </span>
                <span>
                  <span className="block text-sm font-medium">{item.value}</span>
                  <span className="block text-xs text-slate-500">{item.description}</span>
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-slate-300 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
            aria-label="Attach files"
            title="Attach files"
          >
            <Paperclip className="h-4 w-4 text-cyan-300" />
            <span>Upload</span>
          </button>
          <span className="hidden rounded-lg border border-white/10 px-2 py-1 sm:inline">
            Enter to send
          </span>
          <span className="hidden rounded-lg border border-white/10 px-2 py-1 sm:inline">
            Shift+Enter for newline
          </span>
          <span id="copilot-composer-hint" className="sr-only">
            Drag and drop files, or use slash commands and @ mentions.
          </span>
        </div>

        <div className="flex items-center gap-3">
          {disabled ? (
            <span
              id="copilot-composer-status"
              aria-live="polite"
              aria-atomic="true"
              className="text-xs text-cyan-300"
            >
              Generating response...
            </span>
          ) : (
            <CharacterCounter length={value.length} max={MAX_CHARACTERS} />
          )}
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={disabled || value.trim().length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
            aria-label={disabled ? "Generating response, please wait" : "Send message"}
            title={disabled ? "Generating..." : "Send (Enter)"}
          >
            <Send className="h-4 w-4" />
            <span>{disabled ? "Sending..." : "Send"}</span>
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="sr-only"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => normalizeFiles(event.target.files)}
      />
    </div>
  );
}
