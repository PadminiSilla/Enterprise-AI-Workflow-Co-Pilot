"use client";

import Link from "next/link";
import {
  Bot,
  BrainCircuit,
  Bug,
  Lightbulb,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
  Workflow
} from "lucide-react";
import type { CopilotMode } from "../types";

const tabs: Array<{ href: string; mode: CopilotMode; label: string; icon: typeof Sparkles }> = [
  { href: "/copilot", mode: "workspace", label: "Workspace", icon: Sparkles },
  { href: "/copilot/workflows", mode: "workflows", label: "Workflows", icon: Workflow },
  { href: "/copilot/debug", mode: "debug", label: "Debug", icon: Bug },
  { href: "/copilot/memory", mode: "memory", label: "Memory", icon: BrainCircuit },
  { href: "/copilot/agents", mode: "agents", label: "Agents", icon: Bot },
  { href: "/copilot/recommendations", mode: "recommendations", label: "Recommendations", icon: Lightbulb }
];

export function AIWorkspaceHeader({
  mode,
  leftCollapsed,
  rightCollapsed,
  onToggleLeft,
  onToggleRight
}: {
  mode: CopilotMode;
  leftCollapsed: boolean;
  rightCollapsed: boolean;
  onToggleLeft: () => void;
  onToggleRight: () => void;
}) {
  return (
    <section className="rounded-lg border border-white/10 bg-zinc-950/70 p-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-300">Enterprise AI Copilot</p>
          <h1 className="mt-1 text-2xl font-semibold text-white">AI Workflow Operations Workspace</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-400">
            Conversational workflow generation, replay-aware debugging, semantic memory retrieval, multi-agent coordination, and optimization recommendations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300">
            <BrainCircuit className="h-4 w-4 text-cyan-300" /> Tenant-aware / RBAC-aware
          </div>
          <button
            type="button"
            onClick={onToggleLeft}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-neutral-900 px-3 text-sm text-slate-200 hover:bg-white/10"
            aria-label={leftCollapsed ? "Expand session rail" : "Collapse session rail"}
            aria-pressed={leftCollapsed}
            aria-controls="copilot-session-rail"
          >
            {leftCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            <span className="hidden sm:inline">Sessions</span>
          </button>
          <button
            type="button"
            onClick={onToggleRight}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 bg-neutral-900 px-3 text-sm text-slate-200 hover:bg-white/10"
            aria-label={rightCollapsed ? "Expand context panel" : "Collapse context panel"}
            aria-pressed={rightCollapsed}
            aria-controls="copilot-context-panel"
          >
            {rightCollapsed ? <PanelRightOpen className="h-4 w-4" /> : <PanelRightClose className="h-4 w-4" />}
            <span className="hidden sm:inline">Context</span>
          </button>
        </div>
      </div>

      <nav className="mt-4 flex gap-2 overflow-x-auto" aria-label="Copilot modes">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.mode === mode ? "page" : undefined}
            className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm ${
              tab.mode === mode ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-50" : "border-white/10 text-slate-300 hover:bg-white/10"
            }`}
          >
            <tab.icon className="h-4 w-4" /> {tab.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}

