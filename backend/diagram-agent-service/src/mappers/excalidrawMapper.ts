import crypto from "crypto";
import type { ExcalidrawScene, StructuredDiagram, StructuredDiagramEdge, StructuredDiagramNode } from "@enterprise-copilot/shared";

const nodeSize = { width: 220, height: 72 };

const typeDefaults: Record<string, { color: string; stroke: string; icon: string }> = {
  actor: { color: "#0F766E", stroke: "#5EEAD4", icon: "User" },
  service: { color: "#1D4ED8", stroke: "#93C5FD", icon: "Service" },
  database: { color: "#15803D", stroke: "#86EFAC", icon: "DB" },
  queue: { color: "#B45309", stroke: "#FCD34D", icon: "Queue" },
  agent: { color: "#7C3AED", stroke: "#C4B5FD", icon: "AI" },
  external: { color: "#475569", stroke: "#CBD5E1", icon: "Ext" },
  decision: { color: "#B91C1C", stroke: "#FCA5A5", icon: "?" },
  process: { color: "#0E7490", stroke: "#67E8F9", icon: "Step" },
  document: { color: "#9333EA", stroke: "#D8B4FE", icon: "Doc" },
  group: { color: "#334155", stroke: "#94A3B8", icon: "Group" }
};

export function mapStructuredDiagramToExcalidraw(diagram: StructuredDiagram): ExcalidrawScene {
  const positionedNodes = positionNodes(diagram);
  const elements: Array<Record<string, unknown>> = [];

  positionedNodes.forEach((node) => {
    elements.push(createNodeElement(node));
    elements.push(createNodeTextElement(node));
  });

  diagram.edges.forEach((edge) => {
    const source = positionedNodes.find((node) => node.id === edge.from);
    const target = positionedNodes.find((node) => node.id === edge.to);
    if (!source || !target) return;
    elements.push(createArrowElement(edge, source, target));
    if (edge.label) elements.push(createArrowLabelElement(edge, source, target));
  });

  return {
    type: "excalidraw",
    version: "2.18.0",
    source: "enterprise-ai-workflow-copilot/diagram-agent-service",
    author: "diagram-agent-service",
    elements,
    appState: {
      viewBackgroundColor: "#0B1120",
      gridSize: null,
      currentItemStrokeWidth: 2,
      currentItemRoughness: 0
    },
    scrollToContent: true,
    selectedElementIds: {},
    library: []
  };
}

function positionNodes(diagram: StructuredDiagram) {
  const columns = Math.max(1, Math.ceil(Math.sqrt(diagram.nodes.length)));
  return diagram.nodes.map((node, index) => {
    if (typeof node.x === "number" && typeof node.y === "number") return node as StructuredDiagramNode & { x: number; y: number };
    const row = diagram.layout === "top-to-bottom" ? index : Math.floor(index / columns);
    const column = diagram.layout === "top-to-bottom" ? index % columns : index;
    return {
      ...node,
      x: 120 + column * 300,
      y: 120 + row * 170
    };
  });
}

function createNodeElement(node: StructuredDiagramNode & { x: number; y: number }) {
  const style = typeDefaults[node.type] ?? typeDefaults.service;
  return baseElement({
    id: node.id,
    type: "rectangle",
    x: node.x,
    y: node.y,
    width: nodeSize.width,
    height: nodeSize.height,
    strokeColor: style.stroke,
    backgroundColor: node.color ?? style.color,
    fillStyle: "solid",
    strokeWidth: 2,
    roundness: { type: 3 }
  });
}

function createNodeTextElement(node: StructuredDiagramNode & { x: number; y: number }) {
  const style = typeDefaults[node.type] ?? typeDefaults.service;
  const text = `${style.icon}  ${node.label}`;
  return {
    ...baseElement({
      id: `${node.id}-label`,
      type: "text",
      x: node.x + 18,
      y: node.y + 22,
      width: nodeSize.width - 36,
      height: 28,
      strokeColor: "#F8FAFC",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      roundness: null
    }),
    text,
    fontSize: text.length > 28 ? 14 : 16,
    fontFamily: 1,
    textAlign: "center",
    verticalAlign: "middle",
    baseline: 18,
    containerId: node.id,
    originalText: text
  };
}

function createArrowElement(
  edge: StructuredDiagramEdge,
  source: StructuredDiagramNode & { x: number; y: number },
  target: StructuredDiagramNode & { x: number; y: number }
) {
  const start = {
    x: source.x + nodeSize.width,
    y: source.y + nodeSize.height / 2
  };
  const end = {
    x: target.x,
    y: target.y + nodeSize.height / 2
  };
  const width = end.x - start.x;
  const height = end.y - start.y;

  return {
    ...baseElement({
      id: `edge-${edge.from}-${edge.to}-${hash(edge.label ?? "")}`,
      type: "arrow",
      x: start.x,
      y: start.y,
      width,
      height,
      strokeColor: edge.color ?? "#38BDF8",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 2,
      roundness: { type: 2 }
    }),
    points: [[0, 0], [width, height]],
    startBinding: { elementId: source.id, focus: 0, gap: 8 },
    endBinding: { elementId: target.id, focus: 0, gap: 8 },
    startArrowhead: null,
    endArrowhead: "arrow"
  };
}

function createArrowLabelElement(
  edge: StructuredDiagramEdge,
  source: StructuredDiagramNode & { x: number; y: number },
  target: StructuredDiagramNode & { x: number; y: number }
) {
  const text = edge.label ?? "";
  return {
    ...baseElement({
      id: `edge-label-${edge.from}-${edge.to}-${hash(text)}`,
      type: "text",
      x: (source.x + target.x + nodeSize.width) / 2 - 70,
      y: (source.y + target.y) / 2 + 44,
      width: 140,
      height: 20,
      strokeColor: "#BAE6FD",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      roundness: null
    }),
    text,
    fontSize: 13,
    fontFamily: 1,
    textAlign: "center",
    verticalAlign: "middle",
    baseline: 14,
    containerId: null,
    originalText: text
  };
}

function baseElement(input: {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: string;
  strokeWidth: number;
  roundness: unknown;
}) {
  return {
    id: input.id,
    type: input.type,
    x: input.x,
    y: input.y,
    width: input.width,
    height: input.height,
    angle: 0,
    strokeColor: input.strokeColor,
    backgroundColor: input.backgroundColor,
    fillStyle: input.fillStyle,
    strokeWidth: input.strokeWidth,
    roughness: 0,
    opacity: 100,
    roundness: input.roundness,
    seed: stableSeed(input.id),
    version: 1,
    versionNonce: stableSeed(`${input.id}:nonce`),
    isDeleted: false,
    boundElementIds: null,
    updated: Date.now(),
    link: null,
    locked: false
  };
}

function stableSeed(value: string) {
  return Number.parseInt(hash(value).slice(0, 8), 16);
}

function hash(value: string) {
  return crypto.createHash("sha1").update(value).digest("hex").slice(0, 10);
}
