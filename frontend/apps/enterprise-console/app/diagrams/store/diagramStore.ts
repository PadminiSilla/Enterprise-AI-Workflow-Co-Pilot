"use client";

import { create } from "zustand";
import type { DiagramDetail, DiagramSummary, ExcalidrawScene } from "../../lib/api";

type DiagramState = {
  diagrams: DiagramSummary[];
  activeDiagram?: DiagramDetail;
  draftScene?: ExcalidrawScene;
  loading: boolean;
  saving: boolean;
  generating: boolean;
  error?: string;
  setDiagrams: (diagrams: DiagramSummary[]) => void;
  setActiveDiagram: (diagram?: DiagramDetail) => void;
  setDraftScene: (scene?: ExcalidrawScene) => void;
  setLoading: (loading: boolean) => void;
  setSaving: (saving: boolean) => void;
  setGenerating: (generating: boolean) => void;
  setError: (error?: string) => void;
};

export const useDiagramStore = create<DiagramState>((set) => ({
  diagrams: [],
  loading: false,
  saving: false,
  generating: false,
  setDiagrams: (diagrams) => set({ diagrams }),
  setActiveDiagram: (activeDiagram) => set({ activeDiagram, draftScene: activeDiagram?.scene }),
  setDraftScene: (draftScene) => set({ draftScene }),
  setLoading: (loading) => set({ loading }),
  setSaving: (saving) => set({ saving }),
  setGenerating: (generating) => set({ generating }),
  setError: (error) => set({ error })
}));
