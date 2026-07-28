"use client";

import { BrainCircuit, Cpu, Sparkles, User } from "lucide-react";
import type { CopilotRole } from "../types";

const roleConfig: Record<
  CopilotRole,
  { label: string; Icon: typeof Sparkles; colorClass: string; bgClass: string }
> = {
  user: {
    label: "You",
    Icon: User,
    colorClass: "text-cyan-100",
    bgClass: "bg-gradient-to-br from-cyan-500/30 to-sky-600/30 ring-1 ring-cyan-400/30"
  },
  assistant: {
    label: "Copilot",
    Icon: Sparkles,
    colorClass: "text-cyan-300",
    bgClass: "bg-gradient-to-br from-slate-800 to-slate-900 ring-1 ring-cyan-400/20"
  },
  agent: {
    label: "Agent",
    Icon: Cpu,
    colorClass: "text-violet-300",
    bgClass: "bg-gradient-to-br from-violet-900/40 to-slate-900 ring-1 ring-violet-400/20"
  },
  system: {
    label: "System",
    Icon: BrainCircuit,
    colorClass: "text-slate-400",
    bgClass: "bg-gradient-to-br from-slate-800/60 to-slate-900 ring-1 ring-white/10"
  }
};

/**
 * MessageAvatar
 *
 * Compact role-indicating avatar shown at the top-left of each message bubble.
 * Single responsibility: visual role identification.
 */
export function MessageAvatar({ role, agentName }: { role: CopilotRole; agentName?: string }) {
  const config = roleConfig[role] ?? roleConfig.assistant;
  const { Icon, colorClass, bgClass, label } = config;

  return (
    <div
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${bgClass}`}
      aria-hidden="true"
      title={agentName ?? label}
    >
      <Icon className={`h-3.5 w-3.5 ${colorClass}`} />
    </div>
  );
}
