"use client";

import Link from "next/link";
import { Activity, Bot, BrainCircuit, CircleDot, PackageOpen, Play, Radio, Workflow } from "lucide-react";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import { useRuntimeSnapshot } from "../../hooks/useRuntimeSnapshot";
import { MetricTile, ProductSurface, SurfaceHeader } from "../../components/platform/PlatformPrimitives";

const journey = [
  { title: "Mission Control", href: "/dashboard", icon: Activity, story: "Open with executive posture: active runs, reliability, cost, and platform status." },
  { title: "Workflow Studio", href: "/workflows/studio", icon: Workflow, story: "Show how a governed workflow graph moves from intent to runtime-ready orchestration." },
  { title: "Marketplace", href: "/marketplace", icon: PackageOpen, story: "Install a reusable enterprise workflow asset with dependency and governance context." },
  { title: "Runtime", href: "/runtime", icon: Radio, story: "Watch service health, event bus activity, agents, and release posture update in one view." },
  { title: "Observability", href: "/observability", icon: Activity, story: "Trace the execution through metrics, spans, error budget, and runtime telemetry." },
  { title: "Memory Graph", href: "/memory-graph", icon: CircleDot, story: "Explain the knowledge layer: memory entities, semantic evidence, and governance context." },
  { title: "Copilot", href: "/copilot", icon: BrainCircuit, story: "Close with the AI operator: context-aware debugging, recommendations, and next actions." }
];

export function ExecutiveDemo() {
  const { data: platform } = usePlatformSnapshot();
  const { data: runtime } = useRuntimeSnapshot();
  const healthy = runtime?.services.filter((service) => service.status === "healthy").length ?? 0;
  const onlineAgents = platform?.agents.filter((agent) => agent.status === "online").length ?? 0;

  return (
    <div className="page-grid">
      <section className="overflow-hidden rounded-3xl border border-cyan-300/20 bg-gradient-to-br from-slate-950 via-slate-950 to-cyan-950/40 p-7 shadow-2xl shadow-cyan-950/20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300">Executive Demo Mode</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">Enterprise AI Operating System Walkthrough</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
              A boardroom-ready narrative that connects Mission Control, Workflow Studio, Marketplace, Runtime, Observability, Memory Graph, and Copilot.
            </p>
          </div>
          <Link href="/dashboard" className="inline-flex h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-200">
            <Play className="h-4 w-4" /> Start at Mission Control
          </Link>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-4">
        <MetricTile label="Active workflows" value={`${platform?.workflows.activeRuns ?? 0}`} detail="Live workspace overview" />
        <MetricTile label="Runtime health" value={`${healthy}/${runtime?.services.length ?? 0}`} detail="Service checks" />
        <MetricTile label="Agents online" value={`${onlineAgents}/${platform?.agents.length ?? 0}`} detail="Agent health" />
        <MetricTile label="Marketplace assets" value={`${platform?.marketplace.length ?? 0}`} detail="Governed starters" />
      </div>

      <ProductSurface>
        <SurfaceHeader title="Demo Run Of Show" eyebrow="Connected product narrative" />
        <div className="grid gap-4 p-4 lg:grid-cols-7">
          {journey.map((step, index) => {
            const Icon = step.icon;
            return (
              <Link key={step.href} href={step.href} className="group relative rounded-2xl border border-white/10 bg-neutral-900/70 p-4 transition hover:border-cyan-300/40 hover:bg-cyan-300/10">
                {index > 0 ? <div className="absolute -left-4 top-9 hidden h-px w-4 bg-cyan-300/40 lg:block" /> : null}
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-100">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-4 text-sm font-semibold text-white">{index + 1}. {step.title}</p>
                <p className="mt-2 text-xs leading-5 text-slate-400">{step.story}</p>
              </Link>
            );
          })}
        </div>
      </ProductSurface>

      <div className="grid gap-4 xl:grid-cols-2">
        <ProductSurface>
          <SurfaceHeader title="Proof Points" eyebrow="What leadership should see" />
          <div className="space-y-3 p-4 text-sm leading-6 text-slate-300">
            <p>The console now presents the platform as a connected operating system: workspace, runtime, marketplace, memory, observability, and AI assistance share one navigation model.</p>
            <p>BFF aggregation is the primary data path for critical platform context, while realtime websocket events refresh the visible operating state.</p>
            <p>Command Center provides keyboard-first cross-module discovery across workflows, agents, executions, deployments, memory entities, and marketplace assets.</p>
          </div>
        </ProductSurface>

        <ProductSurface>
          <SurfaceHeader title="Executive Close" eyebrow="Copilot-ready summary" action={<Link href="/copilot" className="text-sm text-cyan-200">Open Copilot</Link>} />
          <div className="space-y-3 p-4">
            {(platform?.recommendations ?? []).slice(0, 3).map((recommendation) => (
              <div key={recommendation.id} className="rounded-xl border border-white/10 bg-white/[0.035] p-4">
                <div className="flex items-center gap-3">
                  <Bot className="h-4 w-4 text-cyan-200" />
                  <p className="font-medium text-white">{recommendation.title}</p>
                </div>
                <p className="mt-2 text-sm text-slate-400">{recommendation.description}</p>
              </div>
            ))}
          </div>
        </ProductSurface>
      </div>
    </div>
  );
}
