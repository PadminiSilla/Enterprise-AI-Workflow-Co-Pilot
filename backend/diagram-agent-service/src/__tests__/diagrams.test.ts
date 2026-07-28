import { describe, expect, it } from "vitest";
import { buildSceneFromIntent, createPlaceholderScene, parseDiagramPrompt, parseMermaidGraph } from "../diagrams";
import { mapStructuredDiagramToExcalidraw } from "../mappers/excalidrawMapper";

describe("Diagram parsing utilities", () => {
  it("parses a prompt into nodes and edges", () => {
    const intent = parseDiagramPrompt("Ingest email -> Chunk -> Embed -> Search", "RAG pipeline", "workflow");

    expect(intent.nodes.length).toBeGreaterThan(0);
    expect(intent.edges.length).toBeGreaterThan(0);
    expect(intent.style.edgeColor).toBeDefined();
  });

  it("builds an Excalidraw scene from a diagram intent", () => {
    const intent = parseDiagramPrompt("Collector -> Processor -> Store", "Pipeline", "architecture");
    const scene = buildSceneFromIntent(intent);

    expect(scene.type).toBe("excalidraw");
    expect(scene.elements.length).toBeGreaterThan(0);
    expect(scene.appState.viewBackgroundColor).toBeDefined();
  });

  it("creates a placeholder scene with title and prompt", () => {
    const scene = createPlaceholderScene("Placeholder", "sample prompt");
    expect(scene.elements.some((element: any) => element.type === "text")).toBe(true);
  });

  it("converts a simple Mermaid graph to an Excalidraw scene", () => {
    const scene = parseMermaidGraph("graph LR\nA-->B\nB-->C");
    expect(scene.type).toBe("excalidraw");
    expect(scene.elements.some((element: any) => element.type === "arrow")).toBe(true);
  });

  it("maps structured AI diagram JSON into editable Excalidraw elements", () => {
    const scene = mapStructuredDiagramToExcalidraw({
      title: "Enterprise workflow",
      diagramType: "architecture",
      layout: "left-to-right",
      nodes: [
        { id: "user", label: "User", type: "actor", x: 100, y: 120, color: "#14B8A6" },
        { id: "api", label: "API Gateway", type: "service", x: 420, y: 120, color: "#3B82F6" }
      ],
      edges: [{ from: "user", to: "api", label: "Request Flow" }]
    });

    expect(scene.type).toBe("excalidraw");
    expect(scene.elements.some((element: any) => element.id === "api")).toBe(true);
    expect(scene.elements.some((element: any) => element.type === "arrow")).toBe(true);
  });
});
