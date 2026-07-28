import crypto from "crypto";

export type ExcalidrawScene = {
  type: "excalidraw";
  version: string;
  source: string;
  author?: string;
  elements: unknown[];
  appState: Record<string, unknown>;
  scrollToContent: boolean;
  selectedElementIds: Record<string, boolean>;
  library: unknown[];
};

export type DiagramNode = {
  id: string;
  label: string;
  group?: string;
  backgroundColor: string;
  strokeColor: string;
};

export type DiagramEdge = {
  id: string;
  source: string;
  target: string;
  label?: string;
  strokeColor: string;
};

export type DiagramGroup = {
  label: string;
  nodes: string[];
  color: string;
};

export type DiagramIntent = {
  title: string;
  diagramType: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  groups: DiagramGroup[];
  style: {
    backgroundColor: string;
    nodeBackground: string;
    nodeBorder: string;
    edgeColor: string;
    groupBackground: string;
  };
};

const palette = {
  architecture: {
    backgroundColor: "#020617",
    nodeBackground: "#1e3a8a",
    nodeBorder: "#60a5fa",
    edgeColor: "#38bdf8",
    groupBackground: "#111827"
  },
  workflow: {
    backgroundColor: "#0f172a",
    nodeBackground: "#0f766e",
    nodeBorder: "#2dd4bf",
    edgeColor: "#22d3ee",
    groupBackground: "#06202a"
  },
  default: {
    backgroundColor: "#020617",
    nodeBackground: "#334155",
    nodeBorder: "#94a3b8",
    edgeColor: "#38bdf8",
    groupBackground: "#0f172a"
  }
};

const groupKeywords: Record<string, string[]> = {
  "Ingestion": ["ingest", "upload", "receive", "source", "collector", "capture"],
  "Processing": ["process", "transform", "normalize", "chunk", "encode", "embed", "extract"],
  "Storage": ["storage", "database", "store", "warehouse", "vault", "index"],
  "Agents": ["agent", "orchestrator", "planner", "research", "summarizer", "executor"],
  "User Interface": ["console", "dashboard", "portal", "frontend", "browser"]
};

function normalizeLabel(label: string) {
  return label.trim().replace(/\s+/g, " ").replace(/^[\-\s]+|[\-\s]+$/g, "");
}

function createId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function choosePalette(diagramType: string) {
  if (diagramType.toLowerCase().includes("workflow")) return palette.workflow;
  if (diagramType.toLowerCase().includes("architecture")) return palette.architecture;
  return palette.default;
}

function extractEdges(prompt: string): DiagramEdge[] {
  const edges: DiagramEdge[] = [];
  const edgePatterns = [
    /(.*?)\s*(?:--|=>|->|→|to|feeds into|connects to|flows to)\s*(.*?)(?:\.|,|;|$)/gi,
    /(.*?)\s*\((?:then|next)\)\s*(.*?)(?:\.|,|;|$)/gi
  ];

  for (const pattern of edgePatterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(prompt))) {
      const left = normalizeLabel(match[1]);
      const right = normalizeLabel(match[2]);
      if (!left || !right || left === right) continue;
      edges.push({
        id: createId("edge"),
        source: left,
        target: right,
        label: "",
        strokeColor: palette.default.edgeColor
      });
    }
  }

  return edges;
}

function extractNodes(prompt: string, edges: DiagramEdge[]): string[] {
  const tokens = new Set<string>();

  edges.forEach((edge) => {
    tokens.add(edge.source);
    tokens.add(edge.target);
  });

  const afterWith = prompt.match(/(?:with|including|contains|consists of|composed of|built with)\s+(.+)/i);
  if (afterWith?.[1]) {
    afterWith[1].split(/,|and|\band then\b|\bor\b/gi).map(normalizeLabel).filter(Boolean).forEach((node) => tokens.add(node));
  }

  const bullets = [...prompt.matchAll(/(?:-|\*)\s*([^,;\n]+)/g)].map((match) => normalizeLabel(match[1]));
  bullets.filter(Boolean).forEach((node) => tokens.add(node));

  const fallback = prompt.split(/,|;| and | then | with | including /gi).map(normalizeLabel).filter(Boolean);
  fallback.forEach((node) => {
    if (node.length > 3 && node.split(" ").length <= 5) {
      tokens.add(node);
    }
  });

  return Array.from(tokens).slice(0, 12);
}

function assignGroup(label: string): string | undefined {
  const lower = label.toLowerCase();
  for (const [group, keywords] of Object.entries(groupKeywords)) {
    if (keywords.some((keyword) => lower.includes(keyword))) return group;
  }
  return undefined;
}

function buildGroups(nodes: DiagramNode[]): DiagramGroup[] {
  const groupsMap = new Map<string, DiagramGroup>();
  nodes.forEach((node) => {
    if (!node.group) return;
    const existing = groupsMap.get(node.group);
    if (!existing) {
      groupsMap.set(node.group, {
        label: node.group,
        nodes: [node.id],
        color: node.backgroundColor
      });
    } else {
      existing.nodes.push(node.id);
    }
  });
  return Array.from(groupsMap.values());
}

function createNode(label: string, group: string | undefined, paletteColors: ReturnType<typeof choosePalette>): DiagramNode {
  const groupColor = group ? paletteColors.nodeBackground : paletteColors.nodeBackground;
  return {
    id: createId("node"),
    label,
    group,
    backgroundColor: groupColor,
    strokeColor: paletteColors.nodeBorder
  };
}

export function parseDiagramPrompt(prompt: string, title: string, diagramType: string): DiagramIntent {
  const normalizedPrompt = normalizeLabel(prompt);
  const intentType = diagramType || "architecture";
  const paletteColors = choosePalette(intentType);

  const edges = extractEdges(normalizedPrompt);
  const rawNodes = extractNodes(normalizedPrompt, edges);

  const nodes = rawNodes.length > 0 ? rawNodes.map((label) => createNode(label, assignGroup(label), paletteColors)) : [createNode(title, "Meta", paletteColors)];

  const nodeIds = new Map(nodes.map((node) => [node.label, node.id]));
  const normalizedEdges = edges.map((edge) => ({
    ...edge,
    source: nodeIds.get(edge.source) ?? createId("node"),
    target: nodeIds.get(edge.target) ?? createId("node")
  }));

  const completedEdges = normalizedEdges.length > 0
    ? normalizedEdges
    : nodes.slice(1).map((node, index) => ({
      id: createId("edge"),
      source: nodes[index].id,
      target: node.id,
      label: "",
      strokeColor: paletteColors.edgeColor
    }));

  return {
    title,
    diagramType: intentType,
    nodes,
    edges: completedEdges,
    groups: buildGroups(nodes),
    style: {
      backgroundColor: paletteColors.backgroundColor,
      nodeBackground: paletteColors.nodeBackground,
      nodeBorder: paletteColors.nodeBorder,
      edgeColor: paletteColors.edgeColor,
      groupBackground: paletteColors.groupBackground
    }
  };
}

export function buildSceneFromIntent(intent: DiagramIntent): ExcalidrawScene {
  const groupNodes = new Map<string, DiagramNode[]>();
  const ungrouped: DiagramNode[] = [];

  intent.nodes.forEach((node) => {
    if (node.group) {
      const collection = groupNodes.get(node.group) ?? [];
      collection.push(node);
      groupNodes.set(node.group, collection);
    } else {
      ungrouped.push(node);
    }
  });

  const elements: unknown[] = [];
  const nodePositions = new Map<string, { x: number; y: number }>();
  const groups = Array.from(groupNodes.entries());

  let sectionX = 80;
  const sectionSpacing = 300;

  function addNode(node: DiagramNode, x: number, y: number) {
    nodePositions.set(node.id, { x: x + 20, y: y + 24 });
    elements.push({
      id: node.id,
      type: "rectangle",
      x,
      y,
      width: 220,
      height: 64,
      angle: 0,
      strokeColor: node.strokeColor,
      backgroundColor: node.backgroundColor,
      fillStyle: "solid",
      strokeWidth: 2,
      roughness: 0,
      opacity: 100,
      roundness: "smooth",
      strokeSharpness: "sharp",
      seed: Math.floor(Math.random() * 100000),
      version: 1,
      versionNonce: Math.floor(Math.random() * 100000),
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false
    });
    elements.push({
      id: `${node.id}-text`,
      type: "text",
      x: x + 24,
      y: y + 24,
      width: 180,
      height: 22,
      angle: 0,
      strokeColor: "#f8fafc",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      roughness: 0,
      opacity: 100,
      roundness: "sharp",
      strokeSharpness: "sharp",
      seed: Math.floor(Math.random() * 100000),
      version: 1,
      versionNonce: Math.floor(Math.random() * 100000),
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false,
      text: node.label,
      fontSize: 18,
      fontFamily: 1,
      textAlign: "center",
      verticalAlign: "middle",
      baseline: 18,
      containerId: node.id,
      originalText: node.label
    });
  }

  groups.forEach(([groupLabel, groupNodes], groupIndex) => {
    const startY = 80;
    let positionY = startY;
    const groupX = sectionX;

    groupNodes.forEach((node) => {
      addNode(node, groupX, positionY);
      positionY += 140;
    });

    const groupWidth = 260;
    const groupHeight = Math.max(120, groupNodes.length * 140);
    elements.unshift({
      id: createId("group"),
      type: "rectangle",
      x: groupX - 20,
      y: startY - 40,
      width: groupWidth,
      height: groupHeight + 40,
      angle: 0,
      strokeColor: "transparent",
      backgroundColor: intent.style.groupBackground,
      fillStyle: "solid",
      strokeWidth: 0,
      roughness: 0,
      opacity: 35,
      roundness: "smooth",
      strokeSharpness: "sharp",
      seed: Math.floor(Math.random() * 100000),
      version: 1,
      versionNonce: Math.floor(Math.random() * 100000),
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false
    });
    elements.push({
      id: createId("group-text"),
      type: "text",
      x: groupX,
      y: startY - 32,
      width: 220,
      height: 22,
      angle: 0,
      strokeColor: "#cbd5e1",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 1,
      roughness: 0,
      opacity: 100,
      roundness: "sharp",
      strokeSharpness: "sharp",
      seed: Math.floor(Math.random() * 100000),
      version: 1,
      versionNonce: Math.floor(Math.random() * 100000),
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false,
      text: groupLabel,
      fontSize: 16,
      fontFamily: 1,
      textAlign: "center",
      verticalAlign: "middle",
      baseline: 18,
      containerId: null,
      originalText: groupLabel
    });
    sectionX += sectionSpacing;
  });

  if (ungrouped.length > 0) {
    let positionY = 80;
    ungrouped.forEach((node) => {
      addNode(node, sectionX, positionY);
      positionY += 140;
    });
    sectionX += sectionSpacing;
  }

  intent.edges.forEach((edge) => {
    const sourcePoint = nodePositions.get(edge.source);
    const targetPoint = nodePositions.get(edge.target);
    if (!sourcePoint || !targetPoint) return;

    const dx = targetPoint.x - sourcePoint.x;
    const dy = targetPoint.y - sourcePoint.y;
    elements.push({
      id: edge.id,
      type: "arrow",
      x: sourcePoint.x,
      y: sourcePoint.y,
      width: dx || 120,
      height: dy || 40,
      angle: 0,
      strokeColor: edge.strokeColor,
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 2,
      roughness: 0,
      opacity: 100,
      roundness: "sharp",
      strokeSharpness: "sharp",
      seed: Math.floor(Math.random() * 100000),
      version: 1,
      versionNonce: Math.floor(Math.random() * 100000),
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false,
      startBinding: null,
      endBinding: null,
      points: [[0, 0], [dx || 120, dy || 40]],
      text: edge.label || "",
      textAlign: "center",
      verticalAlign: "middle",
      fontSize: 14,
      fontFamily: 1,
      baseline: 14,
      containerId: null,
      originalText: edge.label || ""
    });
  });

  return {
    type: "excalidraw",
    version: "2.18.0",
    source: "enterprise-ai-workflow-copilot",
    elements,
    appState: {
      viewBackgroundColor: intent.style.backgroundColor,
      gridSize: null
    },
    scrollToContent: true,
    selectedElementIds: {},
    library: []
  };
}

export function createPlaceholderScene(title: string, prompt: string): ExcalidrawScene {
  const scene: ExcalidrawScene = {
    type: "excalidraw",
    version: "2.18.0",
    source: "enterprise-ai-workflow-copilot",
    author: "diagram-agent-fallback",
    elements: [
      {
        id: createId("placeholder"),
        type: "rectangle",
        x: 80,
        y: 40,
        width: 720,
        height: 140,
        angle: 0,
        strokeColor: "#2563eb",
        backgroundColor: "#0f172a",
        fillStyle: "solid",
        strokeWidth: 2,
        roughness: 0,
        opacity: 100,
        roundness: "smooth",
        strokeSharpness: "sharp",
        seed: 1,
        version: 1,
        versionNonce: 1,
        isDeleted: false,
        boundElementIds: null,
        updated: Date.now(),
        link: null,
        locked: false
      },
      {
        id: createId("placeholder-text"),
        type: "text",
        x: 100,
        y: 72,
        width: 680,
        height: 28,
        angle: 0,
        strokeColor: "#f8fafc",
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 1,
        roughness: 0,
        opacity: 100,
        roundness: "sharp",
        strokeSharpness: "sharp",
        seed: 2,
        version: 1,
        versionNonce: 2,
        isDeleted: false,
        boundElementIds: null,
        updated: Date.now(),
        link: null,
        locked: false,
        text: title,
        fontSize: 24,
        fontFamily: 1,
        textAlign: "left",
        verticalAlign: "top",
        baseline: 22,
        containerId: null,
        originalText: title
      },
      {
        id: createId("placeholder-subtext"),
        type: "text",
        x: 100,
        y: 110,
        width: 680,
        height: 20,
        angle: 0,
        strokeColor: "#94a3b8",
        backgroundColor: "transparent",
        fillStyle: "solid",
        strokeWidth: 1,
        roughness: 0,
        opacity: 90,
        roundness: "sharp",
        strokeSharpness: "sharp",
        seed: 3,
        version: 1,
        versionNonce: 3,
        isDeleted: false,
        boundElementIds: null,
        updated: Date.now(),
        link: null,
        locked: false,
        text: prompt,
        fontSize: 16,
        fontFamily: 1,
        textAlign: "left",
        verticalAlign: "top",
        baseline: 18,
        containerId: null,
        originalText: prompt
      }
    ],
    appState: {
      viewBackgroundColor: "#020617",
      gridSize: null
    },
    scrollToContent: true,
    selectedElementIds: {},
    library: []
  };

  return scene;
}

export function parseMermaidGraph(source: string): ExcalidrawScene {
  const lines = source.split("\n").map((line) => line.trim()).filter(Boolean);
  const graphLine = lines.find((line) => line.startsWith("graph ")) || "graph LR";
  const direction = graphLine.includes("TD") || graphLine.includes("TB") ? "vertical" : "horizontal";
  const connections = lines
    .filter((line) => line.includes("-->") || line.includes("->") || line.includes("=>") || line.includes(":>"))
    .map((line) => {
      const tokens = line.split(/-{1,2}>|=>|:>/).map((token) => normalizeLabel(token));
      return {
        left: tokens[0] || "source",
        right: tokens[1] || "target",
        label: line.replace(/.*?-+>\s*/, "").trim()
      };
    });

  const nodes = Array.from(new Set(connections.flatMap((connection) => [connection.left, connection.right])));
  const spacing = 180;
  const elements: unknown[] = [];

  nodes.forEach((node, index) => {
    const x = direction === "horizontal" ? 120 + index * spacing : 160;
    const y = direction === "horizontal" ? 120 : 100 + index * spacing;
    const id = createId("node");
    elements.push({
      id,
      type: "rectangle",
      x,
      y,
      width: 180,
      height: 60,
      angle: 0,
      strokeColor: "#f8fafc",
      backgroundColor: "#0f172a",
      fillStyle: "solid",
      strokeWidth: 1.5,
      roughness: 0,
      opacity: 100,
      roundness: "smooth",
      strokeSharpness: "sharp",
      seed: index + 10,
      version: 1,
      versionNonce: index + 10,
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false,
      text: node,
      fontSize: 16,
      fontFamily: 1,
      textAlign: "center",
      verticalAlign: "middle",
      baseline: 15,
      containerId: null,
      originalText: node
    });
  });

  const nodeIndex = new Map(nodes.map((node, index) => [node, index]));
  connections.forEach((connection, index) => {
    const sourceIndex = nodeIndex.get(connection.left) ?? 0;
    const targetIndex = nodeIndex.get(connection.right) ?? 0;
    const startX = direction === "horizontal" ? 120 + sourceIndex * spacing + 90 : 160 + 90;
    const startY = direction === "horizontal" ? 150 : 100 + sourceIndex * spacing + 30;
    const endX = direction === "horizontal" ? 120 + targetIndex * spacing + 90 : 160 + 90;
    const endY = direction === "horizontal" ? 150 : 100 + targetIndex * spacing + 30;
    elements.push({
      id: createId("edge"),
      type: "arrow",
      x: Math.min(startX, endX),
      y: Math.min(startY, endY),
      width: Math.abs(endX - startX) || 100,
      height: Math.abs(endY - startY) || 20,
      angle: 0,
      strokeColor: "#38bdf8",
      backgroundColor: "transparent",
      fillStyle: "solid",
      strokeWidth: 2,
      roughness: 0,
      opacity: 100,
      roundness: "sharp",
      strokeSharpness: "sharp",
      seed: 2 + index,
      version: 1,
      versionNonce: 2 + index,
      isDeleted: false,
      boundElementIds: null,
      updated: Date.now(),
      link: null,
      locked: false,
      startBinding: null,
      endBinding: null,
      points: [[0, 0], [endX - startX, endY - startY]],
      text: connection.label || "",
      textAlign: "center",
      verticalAlign: "middle",
      fontSize: 14,
      fontFamily: 1,
      baseline: 14,
      containerId: null,
      originalText: connection.label || ""
    });
  });

  return {
    type: "excalidraw",
    version: "2.18.0",
    source: "enterprise-ai-workflow-copilot",
    elements,
    appState: { viewBackgroundColor: "#020617", gridSize: null },
    scrollToContent: true,
    selectedElementIds: {},
    library: []
  };
}
