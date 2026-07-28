"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Download, FileJson, Loader2, Save } from "lucide-react";
import { useDiagrams } from "../diagrams/hooks/useDiagrams";
import type { ExcalidrawScene } from "../lib/api";

const ExcalidrawComponent = dynamic(
  () => import("@excalidraw/excalidraw").then((mod: any) => mod.Excalidraw),
  { ssr: false }
) as React.ComponentType<{
  initialData: ExcalidrawScene;
  excalidrawAPI: (api: any) => void;
  onChange: (elements: Array<Record<string, unknown>>, appState: Record<string, unknown>) => void;
}>;

export default function ExcalidrawEditor({ diagramId }: { diagramId: string }) {
  const { activeDiagram, draftScene, loading, saving, error, loadDiagram, persistDiagram, exportDiagramJson, setDraftScene } = useDiagrams();
  const excalidrawApiRef = useRef<any>(null);
  const [exporting, setExporting] = useState<"png" | "svg" | "json" | null>(null);

  useEffect(() => {
    void loadDiagram(diagramId).catch(() => undefined);
  }, [diagramId, loadDiagram]);

  async function handleSave() {
    const scene = getCurrentScene();
    if (!scene) return;
    await persistDiagram(diagramId, scene, activeDiagram?.title).catch(() => undefined);
  }

  async function handleJsonExport() {
    setExporting("json");
    try {
      const payload = await exportDiagramJson(diagramId);
      downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), `${payload.title || "diagram"}.json`);
    } finally {
      setExporting(null);
    }
  }

  async function handleImageExport(format: "png" | "svg") {
    const scene = getCurrentScene();
    if (!scene) return;
    setExporting(format);
    try {
      const mod = (await import("@excalidraw/excalidraw")) as any;
      if (format === "svg") {
        const svg = await mod.exportToSvg({
          elements: scene.elements,
          appState: scene.appState,
          files: null
        });
        downloadBlob(new Blob([svg.outerHTML], { type: "image/svg+xml" }), `${activeDiagram?.title || "diagram"}.svg`);
        return;
      }

      const blob = await mod.exportToBlob({
        elements: scene.elements,
        appState: scene.appState,
        files: null,
        mimeType: "image/png"
      });
      downloadBlob(blob, `${activeDiagram?.title || "diagram"}.png`);
    } finally {
      setExporting(null);
    }
  }

  function getCurrentScene(): ExcalidrawScene | undefined {
    const api = excalidrawApiRef.current;
    const elements = api?.getSceneElements?.() ?? draftScene?.elements;
    const appState = api?.getAppState?.() ?? draftScene?.appState;
    if (!elements || !appState) return undefined;
    return {
      type: "excalidraw",
      version: draftScene?.version ?? "2.18.0",
      source: "enterprise-ai-workflow-copilot/enterprise-console",
      elements,
      appState,
      scrollToContent: true,
      selectedElementIds: {},
      library: []
    };
  }

  if (loading && !draftScene) {
    return (
      <div className="flex h-[640px] items-center justify-center border border-slate-800 bg-slate-950">
        <Loader2 className="h-5 w-5 animate-spin text-sky-300" />
      </div>
    );
  }

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-50">{activeDiagram?.title ?? "Diagram"}</h2>
          <p className="text-sm text-slate-400">{activeDiagram?.diagramType ?? "architecture"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ToolbarButton label="Save" disabled={saving} onClick={handleSave}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          </ToolbarButton>
          <ToolbarButton label="PNG" disabled={exporting !== null} onClick={() => void handleImageExport("png")}>
            <Download className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label="SVG" disabled={exporting !== null} onClick={() => void handleImageExport("svg")}>
            <Download className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label="JSON" disabled={exporting !== null} onClick={() => void handleJsonExport()}>
            <FileJson className="h-4 w-4" />
          </ToolbarButton>
        </div>
      </div>

      {error ? <div className="border border-red-500/30 bg-red-950/40 px-3 py-2 text-sm text-red-100">{error}</div> : null}

      <div className="h-[640px] overflow-hidden border border-slate-800 bg-slate-950">
        {draftScene ? (
          <ExcalidrawComponent
            initialData={draftScene}
            excalidrawAPI={(api: any) => {
              excalidrawApiRef.current = api;
            }}
            onChange={(elements: Array<Record<string, unknown>>, appState: Record<string, unknown>) => {
              setDraftScene({
                type: "excalidraw",
                version: draftScene.version,
                source: draftScene.source,
                elements,
                appState,
                scrollToContent: true,
                selectedElementIds: {},
                library: []
              });
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">No diagram scene available.</div>
        )}
      </div>
    </section>
  );
}

function ToolbarButton(props: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className="inline-flex h-10 min-w-10 items-center justify-center gap-2 border border-slate-700 bg-slate-900 px-3 text-sm font-medium text-slate-100 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {props.children}
      <span>{props.label}</span>
    </button>
  );
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = sanitizeFileName(fileName);
  anchor.click();
  URL.revokeObjectURL(url);
}

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-z0-9._-]+/gi, "-").replace(/^-+|-+$/g, "") || "diagram";
}
