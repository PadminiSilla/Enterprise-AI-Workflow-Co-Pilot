"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bot,
  BrainCircuit,
  CirclePlay,
  Database,
  GitBranch,
  Loader2,
  PackageCheck,
  Radio,
  RotateCcw,
  Save,
  Sparkles,
  Telescope,
  Workflow
} from "lucide-react";
import { useGoldenPathAction, useGoldenPathDemo } from "../../hooks/useGoldenPathDemo";
import type { GoldenPathStep, GoldenPathStepId } from "../../services/golden-path-api";
import { MetricTile, ProductSurface, RiskBadge, SurfaceHeader } from "../../components/platform/PlatformPrimitives";

const stepIcons: Record<GoldenPathStepId, typeof Sparkles> = {
  authenticate: BadgeCheck,
  "open-copilot": Bot,
  "generate-workflow": Sparkles,
  "load-builder": Workflow,
  "save-workflow": Save,
  "publish-marketplace": PackageCheck,
  "execute-workflow": CirclePlay,
  "runtime-processing": GitBranch,
  "event-bus": Radio,
  observability: Telescope,
  memory: Database,
  planning: BrainCircuit,
  "copilot-summary": Bot
};

function nextIncomplete(steps: GoldenPathStep[]) {
  return steps.find((step) => step.status !== "complete") ?? steps[steps.length - 1];
}

function StepRail({ steps, activeId }: { steps: GoldenPathStep[]; activeId?: GoldenPathStepId }) {
  return (
    <ProductSurface className="overflow-hidden">
      <SurfaceHeader title="Golden Path Walkthrough" eyebrow="Guided demo" />
      <div className="divide-y divide-white/10">
        {steps.map((step, index) => {
          const Icon = stepIcons[step.id];
          const active = step.id === activeId;
          return (
            <div key={step.id} className={`grid grid-cols-[32px_1fr] gap-3 px-4 py-3 ${active ? "bg-cyan-300/10" : ""}`}>
              <div className={`mt-1 flex h-8 w-8 items-center justify-center rounded-lg border ${step.status === "complete" ? "border-emerald-300/30 bg-emerald-300/10 text-emerald-200" : active ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-200" : "border-white/10 bg-neutral-900 text-slate-400"}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">{index + 1}. {step.label}</p>
                  <span className="text-xs capitalize text-slate-400">{step.status}</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{step.surface}</p>
                <p className="mt-2 text-sm text-slate-300">{step.detail}</p>
              </div>
            </div>
          );
        })}
      </div>
    </ProductSurface>
  );
}

function WorkflowPreview({ nodes }: { nodes: Array<{ id: string; label: string; kind: string; status: string; owner: string }> }) {
  return (
    <ProductSurface>
      <SurfaceHeader title="Generated Workflow Graph" eyebrow="Workflow Builder" action={<Link href="/workflows/studio" className="text-sm text-cyan-200">Open builder</Link>} />
      <div className="grid gap-3 p-4 lg:grid-cols-6">
        {nodes.map((node, index) => (
          <div key={node.id} className="relative rounded-lg border border-white/10 bg-neutral-900/80 p-4">
            {index > 0 ? <div className="absolute -left-3 top-8 hidden h-px w-3 bg-cyan-300/50 lg:block" /> : null}
            <div className={`mb-3 h-2 w-10 rounded-full ${node.status === "succeeded" ? "bg-emerald-300" : node.status === "running" ? "bg-cyan-300" : node.status === "waiting" ? "bg-amber-300" : "bg-slate-500"}`} />
            <p className="text-sm font-semibold text-white">{node.label}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-500">{node.kind}</p>
            <p className="mt-4 text-xs text-slate-400">{node.owner}</p>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function EventAndTracePanels({ events, traces }: { events: any[]; traces: any[] }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ProductSurface>
        <SurfaceHeader title="Live Event Stream" eyebrow="Universal event bus" />
        <div className="divide-y divide-white/10">
          {events.map((event) => (
            <div key={event.id} className="grid gap-3 px-4 py-3 md:grid-cols-[96px_1fr_150px]">
              <p className="text-sm text-slate-400">{event.timestamp}</p>
              <div>
                <p className="font-medium text-white">{event.type}</p>
                <p className="text-sm text-slate-400">{event.payload}</p>
              </div>
              <p className="text-sm text-cyan-200">{event.service}</p>
            </div>
          ))}
        </div>
      </ProductSurface>

      <ProductSurface>
        <SurfaceHeader title="Trace Timeline" eyebrow="Observability" />
        <div className="space-y-3 p-4">
          {traces.map((trace) => (
            <div key={trace.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium text-white">{trace.operation}</p>
                <span className="text-sm text-slate-400">{trace.durationMs} ms</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/40">
                <div className={`h-full rounded-full ${trace.status === "ok" ? "bg-emerald-300" : "bg-cyan-300"}`} style={{ width: `${Math.min(100, Math.max(12, trace.durationMs / 24))}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-500">{trace.service}</p>
            </div>
          ))}
        </div>
      </ProductSurface>
    </div>
  );
}

export function GoldenPathDemo() {
  const { data, isLoading, isError } = useGoldenPathDemo();
  const action = useGoldenPathAction();
  const [activeId, setActiveId] = useState<GoldenPathStepId>("authenticate");
  const [autoPlay, setAutoPlay] = useState(false);

  const activeStep = useMemo(() => (data ? nextIncomplete(data.steps) : undefined), [data]);

  useEffect(() => {
    if (activeStep) setActiveId(activeStep.id);
  }, [activeStep]);

  useEffect(() => {
    if (!autoPlay || !data) return;
    const next = nextIncomplete(data.steps);
    if (!next || next.status === "complete") {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => action.mutate({ action: next.id }), 900);
    return () => window.clearTimeout(timer);
  }, [action, autoPlay, data]);

  if (isLoading) {
    return <div className="flex min-h-80 items-center justify-center text-slate-300"><Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading golden path demo</div>;
  }

  if (isError || !data) {
    return <div className="rounded-lg border border-rose-400/20 bg-rose-400/10 p-4 text-rose-100">Golden path demo data is unavailable.</div>;
  }

  const complete = data.steps.filter((step) => step.status === "complete").length;
  const progress = Math.round((complete / data.steps.length) * 100);

  return (
    <div className="page-grid">
      <section className="rounded-lg border border-white/10 bg-zinc-950/70 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">Showcase-ready journey</p>
            <h1 className="mt-2 text-2xl font-semibold text-white">Golden Path Demonstration Flow</h1>
            <p className="mt-2 max-w-4xl text-sm text-slate-400">{data.prompt}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setAutoPlay(true)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300">
              <CirclePlay className="h-4 w-4" /> Run walkthrough
            </button>
            <button type="button" onClick={() => action.mutate({ action: "authenticate", body: { reset: true } })} className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-200 hover:bg-white/10">
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
        </div>
        <div className="mt-5 h-2 overflow-hidden rounded-full bg-black/40">
          <div className="h-full rounded-full bg-cyan-300 transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-sm text-slate-400">{complete}/{data.steps.length} platform capabilities exercised</p>
      </section>

      <div className="grid gap-4 xl:grid-cols-[390px_1fr]">
        <StepRail steps={data.steps} activeId={activeId} />
        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-4">
            <MetricTile label="Execution status" value={data.execution.status} detail={data.execution.id} />
            <MetricTile label="Events emitted" value={String(data.execution.metrics.eventsEmitted)} detail="Lifecycle stream" />
            <MetricTile label="Memory writes" value={String(data.execution.metrics.memoryWrites)} detail="Execution context" />
            <MetricTile label="Agent calls" value={String(data.execution.metrics.agentCalls)} detail={`$${data.execution.metrics.costUsd.toFixed(2)}`} />
          </div>

          <ProductSurface>
            <SurfaceHeader title="Copilot Workspace" eyebrow="Natural language to governed workflow" />
            <div className="grid gap-4 p-4 lg:grid-cols-[1fr_260px]">
              <div className="rounded-lg border border-white/10 bg-neutral-900 p-4">
                <p className="text-sm text-slate-400">User prompt</p>
                <p className="mt-2 text-white">{data.prompt}</p>
              </div>
              <div className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-4">
                <p className="text-sm font-medium text-cyan-50">{data.actor.email}</p>
                <p className="mt-1 text-sm text-cyan-100/80">{data.actor.role}</p>
                <p className="mt-1 text-sm text-cyan-100/80">{data.actor.tenant}</p>
              </div>
            </div>
          </ProductSurface>

          <WorkflowPreview nodes={data.workflow.nodes} />
          <EventAndTracePanels events={data.events} traces={data.traces} />

          <div className="grid gap-4 xl:grid-cols-2">
            <ProductSurface>
              <SurfaceHeader title="Memory Layer Writes" eyebrow="Knowledge graph" />
              <div className="space-y-3 p-4">
                {data.memories.map((memory) => (
                  <div key={memory.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
                    <p className="font-medium text-white">{memory.title}</p>
                    <p className="mt-1 text-sm text-slate-400">{memory.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {memory.entities.map((entity) => <span key={entity} className="rounded-md bg-black/30 px-2 py-1 text-xs text-slate-300">{entity}</span>)}
                    </div>
                  </div>
                ))}
              </div>
            </ProductSurface>

            <ProductSurface>
              <SurfaceHeader title="Autonomous Planning Recommendations" eyebrow="Optimization engine" />
              <div className="space-y-3 p-4">
                {data.recommendations.map((recommendation) => (
                  <div key={recommendation.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-white">{recommendation.title}</p>
                      <RiskBadge risk={recommendation.severity} />
                    </div>
                    <p className="mt-2 text-sm text-slate-400">{recommendation.expectedImpact}</p>
                  </div>
                ))}
              </div>
            </ProductSurface>
          </div>

          <ProductSurface>
            <SurfaceHeader title="Copilot Summary" eyebrow="Executive closeout" action={<Link href="/copilot" className="text-sm text-cyan-200">Open Copilot</Link>} />
            <div className="p-4 text-sm leading-6 text-slate-300">{data.summary}</div>
          </ProductSurface>
        </div>
      </div>
    </div>
  );
}
