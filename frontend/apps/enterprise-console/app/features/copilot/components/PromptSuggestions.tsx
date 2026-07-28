"use client";

import {
  AlertTriangle,
  BrainCircuit,
  DollarSign,
  FileCode2,
  Rocket,
  Search,
  Workflow
} from "lucide-react";
import type { CopilotMode } from "../types";

type Suggestion = { label: string; prompt: string; Icon: typeof Workflow };

const suggestions: Record<CopilotMode, Suggestion[]> = {
  workspace: [
    {
      label: "Generate Workflow",
      prompt:
        "Generate a governed workflow with approvals, retries, observability events, and tenant-safe controls.",
      Icon: Workflow
    },
    {
      label: "Investigate Runtime",
      prompt:
        "Investigate the latest incident, identify likely causes, and recommend a safe recovery path.",
      Icon: AlertTriangle
    },
    {
      label: "Search Memory",
      prompt: "Search memory for relevant policies, incidents, and workflow learnings.",
      Icon: Search
    },
    {
      label: "Explain Runtime Failure",
      prompt:
        "Explain the latest runtime failure using traces, replay context, and event correlations.",
      Icon: FileCode2
    },
    {
      label: "Optimize Deployment",
      prompt:
        "Generate a deployment checklist and controlled rollout plan for the current workflow.",
      Icon: Rocket
    },
    {
      label: "Analyze Logs",
      prompt:
        "Analyze runtime logs and summarize anomalies, owners, and the safest next action.",
      Icon: DollarSign
    },
    {
      label: "Build AI Agent",
      prompt:
        "Build an AI agent with scoped tools, memory policy, evaluation checks, and deployment guardrails.",
      Icon: BrainCircuit
    }
  ],
  workflows: [
    {
      label: "Generate Workflow",
      prompt: "Generate a workflow for vendor risk review with approval and audit events.",
      Icon: Workflow
    },
    {
      label: "Search Memory",
      prompt: "Find prior workflow templates related to governance and human approvals.",
      Icon: Search
    },
    {
      label: "Optimize Cost",
      prompt: "Reduce orchestration cost without changing approval coverage.",
      Icon: DollarSign
    }
  ],
  debug: [
    {
      label: "Investigate Incident",
      prompt: "Diagnose the latest failed execution and propose a rollback-safe fix.",
      Icon: AlertTriangle
    },
    {
      label: "Explain Runtime Failure",
      prompt: "Use replay context to explain where latency increased and why.",
      Icon: FileCode2
    },
    {
      label: "Search Memory",
      prompt: "Find similar failures and previously approved remediations.",
      Icon: Search
    }
  ],
  memory: [
    {
      label: "Search Memory",
      prompt: "Search memory for PII handling policy and cite relevant entities.",
      Icon: BrainCircuit
    },
    {
      label: "Investigate Incident",
      prompt: "Find prior executions similar to this workflow.",
      Icon: AlertTriangle
    },
    {
      label: "Generate Deployment",
      prompt: "Summarize memory-backed deployment guardrails.",
      Icon: Rocket
    }
  ],
  agents: [
    {
      label: "Generate Workflow",
      prompt:
        "Ask the planner, compliance, and runtime agents to draft the safest workflow route.",
      Icon: Workflow
    },
    {
      label: "Investigate Incident",
      prompt: "Coordinate a multi-agent repair plan for the current failure.",
      Icon: AlertTriangle
    },
    {
      label: "Optimize Cost",
      prompt: "Which agent set can reduce cost while preserving policy coverage?",
      Icon: DollarSign
    }
  ],
  recommendations: [
    {
      label: "Optimize Cost",
      prompt: "Rank optimization recommendations by risk and latency impact.",
      Icon: DollarSign
    },
    {
      label: "Generate Deployment",
      prompt: "Turn recommendations into staged implementation tasks.",
      Icon: Rocket
    },
    {
      label: "Search Memory",
      prompt: "Search memory for past recommendation outcomes.",
      Icon: Search
    }
  ]
};

export function PromptSuggestions({
  mode,
  onSelect
}: {
  mode: CopilotMode;
  onSelect: (prompt: string) => void;
}) {
  return (
    <div className="grid gap-2 lg:grid-cols-3" data-testid="prompt-suggestions">
      {suggestions[mode].map((suggestion) => {
        const { Icon } = suggestion;
        return (
          <button
            key={suggestion.label}
            type="button"
            onClick={() => onSelect(suggestion.prompt)}
            className="group flex items-start gap-3 rounded-xl border border-white/10 bg-neutral-900/80 p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:bg-cyan-300/10 hover:shadow-md hover:shadow-black/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400 focus-visible:outline-offset-2"
            aria-label={`Try: ${suggestion.label}`}
            data-testid="suggestion-button"
          >
            <span className="mt-0.5 shrink-0 rounded-lg bg-white/5 p-1.5 transition group-hover:bg-cyan-300/20">
              <Icon
                className="h-3.5 w-3.5 text-cyan-400 transition group-hover:text-cyan-200"
                aria-hidden="true"
              />
            </span>
            <span>
              <span className="block text-sm font-medium text-white">{suggestion.label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-400">
                {suggestion.prompt}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
