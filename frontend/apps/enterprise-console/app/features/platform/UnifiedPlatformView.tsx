"use client";

import Link from "next/link";
import {
  Activity,
  Boxes,
  BrainCircuit,
  Cable,
  CircleDot,
  Cloud,
  Code2,
  GitBranch,
  Layers,
  MessagesSquare,
  PackageOpen,
  Radio,
  Server,
  ShieldCheck,
  Workflow
} from "lucide-react";
import { usePlatformSnapshot } from "../../hooks/usePlatformQueries";
import { useRuntimeSnapshot } from "../../hooks/useRuntimeSnapshot";
import { useWorkspaceManagement } from "../../hooks/useWorkspaceManagement";
import { MetricTile, ProductSurface, RiskBadge, SurfaceHeader } from "../../components/platform/PlatformPrimitives";
import { RuntimeOperationsCenter } from "./RuntimeOperationsCenter";
import { EventStreamMonitor } from "./EventStreamMonitor";
import { ObservabilityDashboard } from "./ObservabilityDashboard";
import { DeploymentCenter } from "./DeploymentCenter";
import { RecommendationCenter } from "./RecommendationCenter";
import type { RiskLevel } from "../../types/platform";

type ViewKind =
  | "dashboard"
  | "workflow-studio"
  | "copilot"
  | "marketplace"
  | "runtime"
  | "observability"
  | "agents"
  | "event-bus"
  | "collaboration"
  | "memory-graph"
  | "kubernetes"
  | "deployments";

const viewMeta: Record<ViewKind, { title: string; eyebrow: string; icon: typeof Workflow }> = {
  dashboard: { title: "Enterprise Platform Dashboard", eyebrow: "Unified shell", icon: Activity },
  "workflow-studio": { title: "Workflow Studio", eyebrow: "Runtime design", icon: Workflow },
  copilot: { title: "Copilot Workspace", eyebrow: "AI operations", icon: BrainCircuit },
  marketplace: { title: "Workflow Marketplace", eyebrow: "Governed assets", icon: PackageOpen },
  runtime: { title: "Runtime Operations Center", eyebrow: "Live runtime command", icon: Server },
  observability: { title: "Observability", eyebrow: "Metrics, traces, logs", icon: Activity },
  agents: { title: "Agent Registry", eyebrow: "Autonomous workforce", icon: Boxes },
  "event-bus": { title: "Event Bus Monitor", eyebrow: "Streams and topics", icon: Radio },
  collaboration: { title: "Collaboration Workspace", eyebrow: "Realtime sessions", icon: MessagesSquare },
  "memory-graph": { title: "Memory Graph Explorer", eyebrow: "Knowledge layer", icon: CircleDot },
  kubernetes: { title: "Kubernetes Status", eyebrow: "Cluster workloads", icon: Cloud },
  deployments: { title: "Deployment Dashboard", eyebrow: "Preview and release", icon: Layers }
};

function statusTone(status: string) {
  if (["healthy", "ready", "online", "succeeded"].includes(status)) return "bg-emerald-400";
  if (["degraded", "progressing", "waiting", "queued"].includes(status)) return "bg-amber-300";
  return "bg-rose-400";
}

// ─── Unchanged local sub-components (preserved from Phase 2A) ────────────────

function ServiceMap() {
  const { data } = useRuntimeSnapshot();
  const services = data?.services ?? [];
  return (
    <ProductSurface>
      <SurfaceHeader
        title="Service Dependency Map"
        eyebrow="Local runtime"
        action={<Link className="text-sm text-cyan-200" href="/runtime">Runtime details</Link>}
      />
      <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
        {services.map((service) => (
          <div key={service.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-white">{service.name}</p>
                <p className="mt-1 text-xs text-slate-400">{service.url}</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-md border border-white/10 px-2 py-1 text-xs text-slate-200">
                <span className={`h-2 w-2 rounded-full ${statusTone(service.status)}`} />
                {service.status}
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {service.dependencies.map((dep) => (
                <span key={dep} className="rounded-md bg-black/30 px-2 py-1 text-xs text-slate-300">
                  {dep}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function WorkflowGraph() {
  const { data } = usePlatformSnapshot();
  const nodes = data?.workflows.nodes ?? [];
  return (
    <ProductSurface>
      <SurfaceHeader title="Workflow Execution Graph" eyebrow="Live orchestration" />
      <div className="grid gap-3 p-4 lg:grid-cols-6">
        {nodes.map((node, index) => (
          <div key={node.id} className="relative rounded-lg border border-white/10 bg-neutral-900/80 p-4">
            {index > 0 ? (
              <div className="absolute -left-3 top-8 hidden h-px w-3 bg-cyan-300/50 lg:block" />
            ) : null}
            <div className={`mb-3 h-2 w-10 rounded-full ${statusTone(node.status)}`} />
            <p className="text-sm font-semibold text-white">{node.label}</p>
            <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-500">{node.kind}</p>
            <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
              <span>{node.latencyMs} ms</span>
              <RiskBadge risk={node.risk} />
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function LegacyEventStream() {
  const { data } = useRuntimeSnapshot();
  return (
    <ProductSurface>
      <SurfaceHeader title="Universal Event Bus" eyebrow="Live event streams" />
      <div className="divide-y divide-white/10">
        {(data?.events ?? []).map((event) => (
          <div key={event.id} className="grid gap-3 px-4 py-3 md:grid-cols-[130px_1fr_160px]">
            <p className="text-sm text-slate-400">{event.timestamp}</p>
            <div>
              <p className="font-medium text-white">{event.type}</p>
              <p className="text-sm text-slate-400">{event.payload}</p>
            </div>
            <p className="text-sm text-cyan-200">{event.stream}</p>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function AgentActivity() {
  const { data } = usePlatformSnapshot();
  return (
    <ProductSurface>
      <SurfaceHeader title="Agent Registry" eyebrow="Runtime workforce" />
      <div className="grid gap-3 p-4 md:grid-cols-3">
        {(data?.agents ?? []).map((agent) => (
          <div key={agent.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium text-white">{agent.name}</p>
              <span className={`h-2.5 w-2.5 rounded-full ${statusTone(agent.status)}`} />
            </div>
            <p className="mt-2 text-sm text-slate-400">{agent.type}</p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
              <span className="text-slate-400">
                Success<br />
                <strong className="text-white">{Math.round(agent.successRate * 100)}%</strong>
              </span>
              <span className="text-slate-400">
                P95<br />
                <strong className="text-white">{agent.p95LatencyMs} ms</strong>
              </span>
              <span className="text-slate-400">
                Queue<br />
                <strong className="text-white">{agent.queueDepth}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function AgentActivityFeed() {
  const { data } = usePlatformSnapshot();
  return (
    <ProductSurface>
      <SurfaceHeader title="Agent Activity" eyebrow="Live assignments" />
      <div className="divide-y divide-white/10">
        {(data?.agents ?? []).map((agent) => (
          <div key={agent.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium text-white">{agent.name}</p>
              <p className="mt-1 text-sm text-slate-400">{agent.type} / {agent.capabilities.join(", ")}</p>
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-300">
              <span>{agent.queueDepth} queued</span>
              <span className={`h-2.5 w-2.5 rounded-full ${statusTone(agent.status)}`} />
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function MemoryGraph() {
  const { data } = usePlatformSnapshot();
  return (
    <ProductSurface>
      <SurfaceHeader title="Memory Graph" eyebrow="Knowledge retrieval" />
      <div className="grid gap-4 p-4 lg:grid-cols-[1fr_1fr]">
        <div className="relative min-h-72 rounded-lg border border-white/10 bg-black/25 p-5">
          {(data?.memories ?? []).map((memory, index) => (
            <div
              key={memory.id}
              className="absolute rounded-lg border border-cyan-300/30 bg-cyan-300/10 px-3 py-2 text-sm text-cyan-50"
              style={{ left: `${12 + index * 24}%`, top: `${18 + (index % 2) * 38}%` }}
            >
              {memory.entities[0]}
            </div>
          ))}
          <div className="absolute left-[43%] top-[42%] rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-4 py-3 text-sm text-emerald-50">
            customer-resolution
          </div>
        </div>
        <div className="space-y-3">
          {(data?.memories ?? []).map((memory) => (
            <div key={memory.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
              <p className="font-medium text-white">{memory.title}</p>
              <p className="mt-1 text-sm text-slate-400">{memory.summary}</p>
              <p className="mt-3 text-xs text-cyan-200">
                semantic score {Math.round(memory.semanticScore * 100)}%
              </p>
            </div>
          ))}
        </div>
      </div>
    </ProductSurface>
  );
}

function KubernetesStatus() {
  const { data } = useRuntimeSnapshot();
  return (
    <ProductSurface>
      <SurfaceHeader title="Kubernetes Workloads" eyebrow="Preview-ready" />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm" role="table">
          <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-3">Workload</th>
              <th scope="col" className="px-4 py-3">Namespace</th>
              <th scope="col" className="px-4 py-3">Kind</th>
              <th scope="col" className="px-4 py-3">Ready</th>
              <th scope="col" className="px-4 py-3">Restarts</th>
              <th scope="col" className="px-4 py-3">Health</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {(data?.workloads ?? []).map((workload) => (
              <tr key={workload.name}>
                <td className="px-4 py-3 font-medium text-white">{workload.name}</td>
                <td className="px-4 py-3 text-slate-300">{workload.namespace}</td>
                <td className="px-4 py-3 text-slate-300">{workload.kind}</td>
                <td className="px-4 py-3 text-slate-300">{workload.ready}</td>
                <td className="px-4 py-3 text-slate-300">{workload.restarts}</td>
                <td className="px-4 py-3">
                  <span className={`inline-block h-2.5 w-2.5 rounded-full ${statusTone(workload.health)}`} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </ProductSurface>
  );
}

function MarketplacePanel() {
  const { data } = usePlatformSnapshot();
  return (
    <ProductSurface>
      <SurfaceHeader title="Governed Marketplace Assets" eyebrow="Install-ready templates" />
      <div className="grid gap-3 p-4 md:grid-cols-3">
        {(data?.marketplace ?? []).map((template) => (
          <div key={template.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
            <p className="font-medium text-white">{template.name}</p>
            <p className="mt-2 text-sm text-slate-400">{template.description}</p>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-300">
              <span>{template.installs.toLocaleString()} installs</span>
              <RiskBadge risk={template.governance as RiskLevel} />
            </div>
          </div>
        ))}
      </div>
    </ProductSurface>
  );
}

function CollaborationWorkspace() {
  const { data } = useWorkspaceManagement();
  const items = data?.collaboration ?? [];
  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <ProductSurface>
        <SurfaceHeader title="Shared Conversations and Workflows" eyebrow="Comments, mentions, participants" />
        <div className="grid gap-3 p-4 xl:grid-cols-2">
          {items.map((item) => (
            <article key={item.id} className="rounded-lg border border-white/10 bg-neutral-900/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-medium text-white">{item.title}</h2>
                  <p className="mt-1 text-sm capitalize text-slate-400">{item.kind} / owner {item.owner} / updated {item.updatedAt}</p>
                </div>
                <span className="rounded-md border border-white/10 px-2 py-1 text-xs capitalize text-slate-200">{item.status}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2" aria-label={`${item.title} participants`}>
                {item.participants.map((participant) => (
                  <span key={participant} className="rounded-md bg-black/30 px-2 py-1 text-xs text-slate-300">{participant}</span>
                ))}
              </div>
              <div className="mt-4 space-y-2" aria-label={`${item.title} comments`}>
                {item.comments.map((comment) => (
                  <div key={comment.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                    <p className="text-sm leading-6 text-slate-300"><strong className="text-white">{comment.author}</strong> {comment.message}</p>
                    <p className="mt-1 text-xs text-cyan-200">{comment.mention ?? "comment"} / {comment.timestamp}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      </ProductSurface>

      <ProductSurface>
        <SurfaceHeader title="Activity Timeline" eyebrow="Workspace activity" />
        <ol className="space-y-3 p-4" aria-label="Collaboration activity timeline">
          {(data?.activityFeed ?? []).map((activity) => (
            <li key={activity.id} className="grid grid-cols-[auto_1fr] gap-3">
              <span className="mt-1 h-3 w-3 rounded-full bg-cyan-300" aria-hidden="true" />
              <div className="rounded-lg border border-white/10 bg-neutral-900/70 p-3">
                <p className="font-medium text-white">{activity.title}</p>
                <p className="mt-1 text-sm text-slate-400">{activity.detail}</p>
                <p className="mt-2 text-xs text-slate-500">{activity.timestamp} / {activity.actor}</p>
              </div>
            </li>
          ))}
        </ol>
      </ProductSurface>
    </div>
  );
}

function Header({ view }: { view: ViewKind }) {
  const meta = viewMeta[view];
  const Icon = meta.icon;
  const { data: platform } = usePlatformSnapshot();
  const { data: runtime } = useRuntimeSnapshot();
  const healthy = runtime?.services.filter((s) => s.status === "healthy").length ?? 0;
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">{meta.eyebrow}</p>
        <div className="mt-2 flex items-center gap-3">
          <div className="rounded-lg border border-cyan-300/20 bg-cyan-300/10 p-2 text-cyan-100">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-semibold text-white">{meta.title}</h1>
        </div>
        <p className="mt-2 text-sm text-slate-400">
          Tenant: {platform?.tenant.name ?? "Acme Enterprise"} · Role:{" "}
          {platform?.tenant.rbacProfile ?? "Platform Administrator"}
        </p>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <Link className="rounded-lg border border-white/10 bg-neutral-900 px-3 py-2 text-slate-200" href="/runtime">
          Services {healthy}/{runtime?.services.length ?? 0}
        </Link>
        <Link className="rounded-lg border border-white/10 bg-neutral-900 px-3 py-2 text-slate-200" href="/observability">
          Grafana
        </Link>
        <Link className="rounded-lg border border-white/10 bg-neutral-900 px-3 py-2 text-slate-200" href="/deployments">
          Previews
        </Link>
      </div>
    </div>
  );
}

export function UnifiedPlatformView({ view }: { view: ViewKind }) {
  const { data: platform } = usePlatformSnapshot();

  // Shared top metric strip (preserved for non-dedicated views)
  const sharedMetrics = (
    <div className="grid gap-4 md:grid-cols-4">
      <MetricTile label="Active workflow runs" value={`${platform?.workflows.activeRuns ?? 0}`} detail="Across runtime queues" />
      <MetricTile label="Success rate" value={`${Math.round((platform?.workflows.successRate ?? 0) * 1000) / 10}%`} detail="Last 24 hours" />
      <MetricTile label="Agents online" value={`${platform?.agents.filter((a) => a.status === "online").length ?? 0}/${platform?.agents.length ?? 0}`} detail="Registry availability" />
      <MetricTile label="Cost today" value={`$${Math.round(platform?.workflows.costToday ?? 0).toLocaleString()}`} detail="Workflow execution" />
    </div>
  );

  return (
    <div className="page-grid">
      <Header view={view} />

      {/* ── Phase 3 dedicated views ── */}

      {view === "runtime" ? <RuntimeOperationsCenter /> : null}

      {view === "observability" ? (
        <>
          <ObservabilityDashboard />
          <RecommendationCenter />
        </>
      ) : null}

      {view === "event-bus" ? <EventStreamMonitor /> : null}

      {view === "deployments" ? <DeploymentCenter /> : null}

      {/* ── Legacy/fallback views (unchanged behavior) ── */}

      {view === "dashboard" ? (
        <>
          {sharedMetrics}
          <ServiceMap />
          <WorkflowGraph />
          <div className="grid gap-4 xl:grid-cols-2">
            <LegacyEventStream />
            <AgentActivity />
          </div>
        </>
      ) : null}

      {view === "workflow-studio" ? (
        <>
          {sharedMetrics}
          <WorkflowGraph />
        </>
      ) : null}

      {view === "copilot" ? (
        <>
          {sharedMetrics}
          <div className="grid gap-4 xl:grid-cols-2">
            <AgentActivity />
            <MemoryGraph />
          </div>
        </>
      ) : null}

      {view === "marketplace" ? (
        <>
          {sharedMetrics}
          <MarketplacePanel />
        </>
      ) : null}

      {view === "agents" ? (
        <>
          {sharedMetrics}
          <AgentActivity />
          <AgentActivityFeed />
        </>
      ) : null}

      {view === "collaboration" ? (
        <>
          {sharedMetrics}
          <CollaborationWorkspace />
        </>
      ) : null}

      {view === "memory-graph" ? (
        <>
          {sharedMetrics}
          <MemoryGraph />
        </>
      ) : null}

      {view === "kubernetes" ? (
        <>
          {sharedMetrics}
          <KubernetesStatus />
        </>
      ) : null}
    </div>
  );
}
