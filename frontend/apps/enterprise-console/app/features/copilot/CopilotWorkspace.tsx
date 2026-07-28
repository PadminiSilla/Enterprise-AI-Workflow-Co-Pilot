"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { AIWorkspaceHeader } from "./components/AIWorkspaceHeader";
import { AICommandPalette } from "./components/AICommandPalette";
import { ContextSidebar } from "./components/ContextSidebar";
import { CopilotChat } from "./components/CopilotChat";
import { CopilotSessionManager } from "./components/CopilotSessionManager";
import { ExecutionAssistant } from "./components/ExecutionAssistant";
import { FailureDiagnosisPanel } from "./components/FailureDiagnosisPanel";
import { MemorySearchPanel } from "./components/MemorySearchPanel";
import { MultiAgentConversation } from "./components/MultiAgentConversation";
import { RecommendationSidebar } from "./components/RecommendationSidebar";
import { ReasoningTraceViewer } from "./components/ReasoningTraceViewer";
import { ReplayDebugger } from "./components/ReplayDebugger";
import { WorkflowGenerator } from "./components/WorkflowGenerator";
import { useCopilotSocket } from "./hooks/useCopilotSocket";
import { useCopilotStore } from "./store/copilot-store";
import { createCopilotContext, type CopilotMode } from "./types";
import type { PlatformSnapshot } from "../../types/platform";

const STORAGE_KEYS = {
  leftRailCollapsed: "copilot.leftRailCollapsed",
  rightPanelCollapsed: "copilot.rightPanelCollapsed"
} as const;

function ModePanel({ mode, snapshot }: { mode: CopilotMode; snapshot: PlatformSnapshot }) {
  const context = createCopilotContext(snapshot);
  if (mode === "workflows") return <WorkflowGenerator />;
  if (mode === "debug") return <div className="grid gap-4"><FailureDiagnosisPanel context={context} /><ReplayDebugger context={context} /></div>;
  if (mode === "memory") return <MemorySearchPanel context={context} />;
  if (mode === "agents") return <MultiAgentConversation context={context} />;
  if (mode === "recommendations") return <RecommendationSidebar context={context} />;
  return <div className="grid gap-4"><ExecutionAssistant snapshot={snapshot} /><ReasoningTraceViewer context={context} /></div>;
}

export function CopilotWorkspace({ snapshot, mode = "workspace" }: { snapshot: PlatformSnapshot; mode?: CopilotMode }) {
  const setMode = useCopilotStore((state) => state.setMode);
  const context = createCopilotContext(snapshot);
  useCopilotSocket();

  useEffect(() => setMode(mode), [mode, setMode]);

  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const hasMounted = typeof window !== "undefined";

  useEffect(() => {
    if (!hasMounted) return;
    setLeftCollapsed(window.localStorage.getItem(STORAGE_KEYS.leftRailCollapsed) === "true");
    setRightCollapsed(window.localStorage.getItem(STORAGE_KEYS.rightPanelCollapsed) === "true");
  }, [hasMounted]);

  useEffect(() => {
    if (!hasMounted) return;
    window.localStorage.setItem(STORAGE_KEYS.leftRailCollapsed, String(leftCollapsed));
  }, [hasMounted, leftCollapsed]);

  useEffect(() => {
    if (!hasMounted) return;
    window.localStorage.setItem(STORAGE_KEYS.rightPanelCollapsed, String(rightCollapsed));
  }, [hasMounted, rightCollapsed]);

  return (
    <div className="space-y-4">
      <AIWorkspaceHeader
        mode={mode}
        leftCollapsed={leftCollapsed}
        rightCollapsed={rightCollapsed}
        onToggleLeft={() => setLeftCollapsed((value) => !value)}
        onToggleRight={() => setRightCollapsed((value) => !value)}
      />

      <div className="flex justify-between gap-3 2xl:hidden">
        <button type="button" onClick={() => setHistoryOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-neutral-900 px-3 text-sm text-slate-200 hover:bg-white/10" aria-label="Open conversation history">
          <Menu className="h-4 w-4" />
          History
        </button>
      </div>

      {historyOpen ? (
        <div className="fixed inset-0 z-50 bg-black/60 2xl:hidden" role="dialog" aria-modal="true" aria-label="Conversation history drawer">
          <div className="h-full w-full max-w-sm overflow-y-auto bg-slate-950 p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-white">Conversation History</p>
              <button type="button" onClick={() => setHistoryOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-200" aria-label="Close conversation history">
                <X className="h-4 w-4" />
              </button>
            </div>
            <CopilotSessionManager mode={mode} onSelect={() => setHistoryOpen(false)} />
            <div className="mt-4">
              <AICommandPalette />
            </div>
          </div>
        </div>
      ) : null}

      <div
        className={`grid gap-4 ${
          leftCollapsed
            ? "2xl:grid-cols-[minmax(0,7fr)_minmax(0,3fr)]"
            : "2xl:grid-cols-[280px_minmax(0,7fr)_minmax(0,3fr)]"
        }`}
      >
        {!leftCollapsed ? (
          <div id="copilot-session-rail" className="hidden space-y-4 2xl:block" aria-label="Session rail">
            <CopilotSessionManager mode={mode} />
            <AICommandPalette />
          </div>
        ) : (
          <div id="copilot-session-rail" className="sr-only" aria-hidden="true" />
        )}

        <CopilotChat context={context} mode={mode} />

        {!rightCollapsed ? (
          <div id="copilot-context-panel" className="space-y-4" aria-label="Context panel">
            <ContextSidebar context={context} />
            <ModePanel mode={mode} snapshot={snapshot} />
          </div>
        ) : (
          <div id="copilot-context-panel" className="sr-only" aria-hidden="true" />
        )}
      </div>
    </div>
  );
}
