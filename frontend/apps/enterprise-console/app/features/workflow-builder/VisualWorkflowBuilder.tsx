"use client";

import { useCallback, useEffect, useMemo } from "react";
import type { DragEvent } from "react";
import ReactFlow, {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  addEdge,
  type Connection,
  type Edge,
  type Node,
  useEdgesState,
  useNodesState,
  useReactFlow,
  ReactFlowProvider
} from "reactflow";
import { Bot, GitBranch, Play, Save, WandSparkles } from "lucide-react";
import { ProductSurface, SurfaceHeader, RiskBadge } from "../../components/platform/PlatformPrimitives";
import { useGenerateWorkflow, useOptimizeWorkflow } from "../../hooks/usePlatformQueries";
import { useWorkspaceStore } from "../../store/workspace-store";
import type { PlatformSnapshot, WorkflowNode, WorkflowNodeKind } from "../../types/platform";

const nodeKinds: Array<{ kind: WorkflowNodeKind; label: string; detail: string }> = [
  { kind: "trigger", label: "Trigger", detail: "Webhook, schedule, stream" },
  { kind: "agent", label: "Agent", detail: "Planner or specialist" },
  { kind: "memory", label: "Memory", detail: "Semantic graph lookup" },
  { kind: "decision", label: "Decision", detail: "Policy or branch" },
  { kind: "approval", label: "Approval", detail: "RBAC gate" },
  { kind: "tool", label: "Tool", detail: "Business action" },
  { kind: "event", label: "Event", detail: "Publish to bus" }
];

const kindTone: Record<WorkflowNodeKind, string> = {
  trigger: "border-emerald-400/30 bg-emerald-400/10 text-emerald-100",
  agent: "border-cyan-400/30 bg-cyan-400/10 text-cyan-100",
  tool: "border-violet-400/30 bg-violet-400/10 text-violet-100",
  decision: "border-amber-400/30 bg-amber-400/10 text-amber-100",
  approval: "border-rose-400/30 bg-rose-400/10 text-rose-100",
  memory: "border-blue-400/30 bg-blue-400/10 text-blue-100",
  event: "border-teal-400/30 bg-teal-400/10 text-teal-100"
};

function toCanvasNode(node: WorkflowNode, index: number): Node<WorkflowNode> {
  return {
    id: node.id,
    type: "workflow",
    position: { x: 80 + (index % 3) * 280, y: 80 + Math.floor(index / 3) * 170 },
    data: node,
    className: "workflow-canvas-node"
  };
}

function toCanvasEdge(edge: PlatformSnapshot["workflows"]["edges"][number]): Edge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label,
    animated: true,
    type: "smoothstep"
  };
}

function WorkflowNodeCard({ data }: { data: WorkflowNode }) {
  return (
    <div className="w-60 rounded-lg border border-white/10 bg-neutral-950 p-3 text-left shadow-xl shadow-black/30">
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-md border px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] ${kindTone[data.kind]}`}>{data.kind}</span>
        <RiskBadge risk={data.risk} />
      </div>
      <p className="mt-3 text-sm font-semibold text-white">{data.label}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] text-slate-400">
        <span>{data.owner}</span>
        <span>{data.latencyMs}ms</span>
        <span>${data.cost.toFixed(2)}</span>
      </div>
    </div>
  );
}

const nodeTypes = { workflow: WorkflowNodeCard };

function VisualWorkflowBuilderCanvas({ snapshot }: { snapshot: PlatformSnapshot }) {
  const selectedNodeId = useWorkspaceStore((state) => state.selectedNodeId);
  const setSelectedNodeId = useWorkspaceStore((state) => state.setSelectedNodeId);
  const prompt = useWorkspaceStore((state) => state.copilotPrompt);
  const setPrompt = useWorkspaceStore((state) => state.setCopilotPrompt);
  const setBuilderNodes = useWorkspaceStore((state) => state.setBuilderNodes);
  const { screenToFlowPosition } = useReactFlow();
  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const generate = useGenerateWorkflow();
  const optimize = useOptimizeWorkflow();

  useEffect(() => {
    setBuilderNodes(snapshot.workflows.nodes);
    setNodes(snapshot.workflows.nodes.map(toCanvasNode));
    setEdges(snapshot.workflows.edges.map(toCanvasEdge));
  }, [snapshot.workflows.edges, snapshot.workflows.nodes, setBuilderNodes, setEdges, setNodes]);

  useEffect(() => {
    if (!generate.data?.nodes) return;
    setBuilderNodes(generate.data.nodes);
    setNodes(generate.data.nodes.map(toCanvasNode));
    setEdges(generate.data.nodes.slice(1).map((node, index) => ({
      id: `generated-${index}`,
      source: generate.data.nodes[index].id,
      target: node.id,
      type: "smoothstep",
      animated: true
    })));
  }, [generate.data, setBuilderNodes, setEdges, setNodes]);

  const selected = useMemo(() => nodes.find((node) => node.id === selectedNodeId)?.data, [nodes, selectedNodeId]);
  const runnableSnapshot = useMemo(
    () => ({
      ...snapshot,
      workflows: {
        ...snapshot.workflows,
        nodes: nodes.map((node) => node.data),
        edges: edges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target, label: typeof edge.label === "string" ? edge.label : undefined }))
      }
    }),
    [edges, nodes, snapshot]
  );

  const onConnect = useCallback((connection: Connection) => setEdges((current) => addEdge({ ...connection, type: "smoothstep", animated: true }, current)), [setEdges]);

  const onDragStart = (event: DragEvent<HTMLButtonElement>, kind: WorkflowNodeKind) => {
    event.dataTransfer.setData("application/workflow-node-kind", kind);
    event.dataTransfer.effectAllowed = "move";
  };

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const kind = event.dataTransfer.getData("application/workflow-node-kind") as WorkflowNodeKind;
      if (!kind) return;
      const count = nodes.length + 1;
      const node: WorkflowNode = {
        id: `${kind}-${Date.now()}`,
        label: `${kind.charAt(0).toUpperCase()}${kind.slice(1)} step ${count}`,
        kind,
        owner: kind === "agent" ? "agent-registry" : kind === "memory" ? "knowledge-graph" : "workflow-runtime",
        status: "queued",
        latencyMs: kind === "approval" ? 3000 : 640,
        cost: kind === "agent" ? 0.08 : kind === "tool" ? 0.04 : 0,
        risk: kind === "approval" || kind === "tool" ? "medium" : "low",
        capabilities: [kind]
      };
      const canvasNode = { ...toCanvasNode(node, count), position: screenToFlowPosition({ x: event.clientX, y: event.clientY }) };
      setNodes((current) => {
        const next = current.concat(canvasNode);
        setBuilderNodes(next.map((item) => item.data));
        return next;
      });
    },
    [nodes, screenToFlowPosition, setBuilderNodes, setNodes]
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <ProductSurface>
        <SurfaceHeader
          title="Visual Workflow Builder"
          eyebrow="Drag, branch, approve, execute"
          action={
            <div className="flex gap-2">
              <button className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-200 hover:bg-white/10" type="button">
                <Save className="h-4 w-4" /> Save
              </button>
              <button className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-medium text-slate-950 hover:bg-cyan-300" type="button">
                <Play className="h-4 w-4" /> Run
              </button>
            </div>
          }
        />
        <div className="grid gap-0 lg:grid-cols-[220px_1fr]">
          <aside className="border-b border-white/10 p-4 lg:border-b-0 lg:border-r">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Palette</p>
            <div className="mt-3 grid gap-2">
              {nodeKinds.map((item) => (
                <button
                  key={item.kind}
                  type="button"
                  draggable
                  onDragStart={(event) => onDragStart(event, item.kind)}
                  className="rounded-lg border border-white/10 bg-neutral-900 p-3 text-left hover:border-cyan-300/60 hover:bg-cyan-300/10"
                >
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                  <span className="mt-1 block text-xs text-slate-400">{item.detail}</span>
                </button>
              ))}
            </div>
          </aside>
          <div className="h-[680px] min-h-[520px] bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.08),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.8),rgba(9,9,11,0.92))]" onDrop={onDrop} onDragOver={(event) => event.preventDefault()}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              fitView
              proOptions={{ hideAttribution: true }}
            >
              <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgba(148, 163, 184, 0.24)" />
              <MiniMap pannable zoomable nodeColor="#22d3ee" maskColor="rgba(2, 6, 23, 0.58)" />
              <Controls position="bottom-left" />
              <Panel position="top-right" className="rounded-lg border border-white/10 bg-neutral-950/90 px-3 py-2 text-xs text-slate-300">
                {nodes.length} steps / {edges.length} links / RBAC-aware
              </Panel>
            </ReactFlow>
          </div>
        </div>
      </ProductSurface>

      <div className="grid gap-4">
        <ProductSurface>
          <SurfaceHeader title="AI generation" eyebrow="Copilot" />
          <div className="space-y-3 p-4">
            <textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              className="min-h-32 w-full resize-none rounded-lg border border-white/10 bg-zinc-950 p-3 text-sm text-white outline-none focus:border-cyan-300"
            />
            <button
              type="button"
              onClick={() => generate.mutate(prompt)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-3 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
            >
              <WandSparkles className="h-4 w-4" /> Generate workflow
            </button>
            {generate.data ? <p className="text-sm text-emerald-300">{generate.data.summary}</p> : null}
          </div>
        </ProductSurface>

        <ProductSurface>
          <SurfaceHeader title="Inspector" eyebrow="Selected node" />
          <div className="space-y-3 p-4 text-sm">
            {selected ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-white">{selected.label}</p>
                  <RiskBadge risk={selected.risk} />
                </div>
                <p className="text-slate-400">{selected.owner}</p>
                <div className="grid grid-cols-2 gap-2">
                  <span className="rounded-lg bg-white/5 p-2 text-slate-300">{selected.latencyMs}ms</span>
                  <span className="rounded-lg bg-white/5 p-2 text-slate-300">${selected.cost.toFixed(2)}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.capabilities.map((capability) => (
                    <span key={capability} className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-300">{capability}</span>
                  ))}
                </div>
              </>
            ) : (
              <p className="text-slate-400">Select a workflow node to inspect runtime, cost, risk, and capabilities.</p>
            )}
          </div>
        </ProductSurface>

        <ProductSurface>
          <SurfaceHeader title="Planner actions" eyebrow="Optimization" />
          <div className="space-y-3 p-4">
            <button
              type="button"
              onClick={() => optimize.mutate(runnableSnapshot)}
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10"
            >
              <GitBranch className="h-4 w-4" /> Optimize execution path
            </button>
            <button type="button" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-slate-100 hover:bg-white/10">
              <Bot className="h-4 w-4" /> Recommend agents
            </button>
            {optimize.data ? <p className="text-sm text-cyan-200">Optimization score: {optimize.data.score ? String(optimize.data.score) : "ready"}</p> : null}
          </div>
        </ProductSurface>
      </div>
    </div>
  );
}

export function VisualWorkflowBuilder({ snapshot }: { snapshot: PlatformSnapshot }) {
  return (
    <ReactFlowProvider>
      <VisualWorkflowBuilderCanvas snapshot={snapshot} />
    </ReactFlowProvider>
  );
}
