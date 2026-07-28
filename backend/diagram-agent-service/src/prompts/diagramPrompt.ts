import type { StructuredDiagram } from "@enterprise-copilot/shared";

export function buildDiagramSystemPrompt() {
  return [
    "You are the Diagram Agent for an enterprise AI workflow platform.",
    "Return only strict JSON with this shape:",
    '{"title":"string","diagramType":"architecture","layout":"left-to-right","nodes":[{"id":"api","label":"API Gateway","type":"service","x":100,"y":200,"color":"#3B82F6"}],"edges":[{"from":"user","to":"api","label":"Request Flow"}],"metadata":{}}',
    "Allowed node types: actor, service, database, queue, agent, external, decision, process, document, group.",
    "Use stable lowercase ids with letters, numbers, dots, colons, underscores, or hyphens.",
    "Prefer explicit x/y coordinates for readable diagrams. Use consistent spacing.",
    "Create production architecture diagrams with clear service boundaries, data stores, queues, AI agents, and request/data flow labels.",
    "Do not include Markdown, comments, Mermaid, or prose."
  ].join("\n");
}

export function buildDiagramUserPrompt(input: { prompt: string; title?: string; diagramType: string }) {
  return JSON.stringify({
    task: "Convert this natural language request into structured diagram JSON.",
    title: input.title,
    diagramType: input.diagramType,
    prompt: input.prompt
  });
}

export function createDeterministicStructuredDiagram(input: { prompt: string; title: string; diagramType: string }): StructuredDiagram {
  const segments = input.prompt
    .split(/->|=>|-->|,|;|\n|\band then\b|\bthen\b/gi)
    .map((part) => part.trim().replace(/^[*-]\s*/, ""))
    .filter((part) => part.length > 0)
    .slice(0, 12);

  const labels = segments.length > 0 ? segments : [input.title];
  const nodes = labels.map((label, index) => ({
    id: normalizeId(label, `node-${index + 1}`),
    label: label.slice(0, 120),
    type: inferNodeType(label),
    x: 120 + index * 260,
    y: 160 + (index % 2) * 120,
    color: colorForLabel(label)
  }));

  return {
    title: input.title,
    diagramType: input.diagramType,
    layout: "left-to-right",
    nodes,
    edges: nodes.slice(1).map((node, index) => ({
      from: nodes[index].id,
      to: node.id,
      label: "flow"
    })),
    metadata: { source: "deterministic-fallback" }
  };
}

function normalizeId(label: string, fallback: string) {
  const normalized = label
    .toLowerCase()
    .replace(/[^a-z0-9._:-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return normalized || fallback;
}

function inferNodeType(label: string) {
  const value = label.toLowerCase();
  if (/(user|customer|admin|operator|actor)/.test(value)) return "actor" as const;
  if (/(postgres|database|db|warehouse|redis|store|index|vector)/.test(value)) return "database" as const;
  if (/(queue|topic|stream|bus|kafka|bullmq)/.test(value)) return "queue" as const;
  if (/(agent|planner|research|summarizer|executor|orchestrator)/.test(value)) return "agent" as const;
  if (/(decision|branch|gateway|condition)/.test(value)) return "decision" as const;
  if (/(email|slack|github|jira|external|api)/.test(value)) return "external" as const;
  return "service" as const;
}

function colorForLabel(label: string) {
  const type = inferNodeType(label);
  const colors = {
    actor: "#14B8A6",
    service: "#3B82F6",
    database: "#22C55E",
    queue: "#F59E0B",
    agent: "#8B5CF6",
    external: "#64748B",
    decision: "#EF4444",
    process: "#06B6D4",
    document: "#A855F7",
    group: "#475569"
  };
  return colors[type];
}
