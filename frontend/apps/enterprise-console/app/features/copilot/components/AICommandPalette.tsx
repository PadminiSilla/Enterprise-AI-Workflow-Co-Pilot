"use client";

import { Command } from "lucide-react";
import { useCopilotStore } from "../store/copilot-store";
import type { CopilotMode } from "../types";

const commands: Array<{ label: string; mode: CopilotMode; prompt: string }> = [
  { label: "Generate workflow", mode: "workflows", prompt: "Generate a production workflow with semantic memory retrieval and approval controls." },
  { label: "Diagnose failure", mode: "debug", prompt: "Diagnose the latest orchestration failure using replay and trace context." },
  { label: "Search memory", mode: "memory", prompt: "Find memory records related to approval policies and PII controls." },
  { label: "Coordinate agents", mode: "agents", prompt: "Ask planner, compliance, and runtime agents to recommend a safe execution plan." }
];

export function AICommandPalette() {
  const setMode = useCopilotStore((state) => state.setMode);
  const setInput = useCopilotStore((state) => state.setInput);

  return (
    <section className="rounded-lg border border-white/10 bg-zinc-950/70 p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white"><Command className="h-4 w-4 text-cyan-300" /> AI Command Palette</div>
      <div className="grid gap-2">
        {commands.map((command) => (
          <button key={command.label} type="button" onClick={() => { setMode(command.mode); setInput(command.prompt); }} className="rounded-lg border border-white/10 bg-neutral-900 p-3 text-left text-sm text-slate-300 hover:border-cyan-300/50 hover:bg-cyan-300/10">
            {command.label}
          </button>
        ))}
      </div>
    </section>
  );
}
