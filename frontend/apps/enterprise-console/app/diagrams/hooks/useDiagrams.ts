"use client";

import { useCallback } from "react";
import { createDiagram, getDiagram, getDiagrams, getDiagramExport, saveDiagram, type ExcalidrawScene } from "../../lib/api";
import { useDiagramStore } from "../store/diagramStore";

export function useDiagrams() {
  const diagrams = useDiagramStore((state) => state.diagrams);
  const activeDiagram = useDiagramStore((state) => state.activeDiagram);
  const draftScene = useDiagramStore((state) => state.draftScene);
  const loading = useDiagramStore((state) => state.loading);
  const saving = useDiagramStore((state) => state.saving);
  const generating = useDiagramStore((state) => state.generating);
  const error = useDiagramStore((state) => state.error);
  const setDraftScene = useDiagramStore((state) => state.setDraftScene);

  const loadDiagrams = useCallback(async () => {
    const store = useDiagramStore.getState();
    store.setLoading(true);
    store.setError(undefined);
    try {
      const loaded = await getDiagrams();
      store.setDiagrams(loaded);
      return loaded;
    } catch (error) {
      store.setError(error instanceof Error ? error.message : "Failed to load diagrams");
      throw error;
    } finally {
      store.setLoading(false);
    }
  }, []);

  const loadDiagram = useCallback(async (id: string) => {
    const store = useDiagramStore.getState();
    store.setLoading(true);
    store.setError(undefined);
    try {
      const diagram = await getDiagram(id);
      store.setActiveDiagram(diagram);
      return diagram;
    } catch (error) {
      store.setError(error instanceof Error ? error.message : "Failed to load diagram");
      throw error;
    } finally {
      store.setLoading(false);
    }
  }, []);

  const generateDiagram = useCallback(async (prompt: string, title?: string, diagramType = "architecture") => {
    const store = useDiagramStore.getState();
    store.setGenerating(true);
    store.setError(undefined);
    try {
      const diagram = await createDiagram(prompt, title, diagramType);
      store.setActiveDiagram(diagram);
      store.setDiagrams([diagram, ...store.diagrams.filter((item) => item.id !== diagram.id)]);
      return diagram;
    } catch (error) {
      store.setError(error instanceof Error ? error.message : "Failed to generate diagram");
      throw error;
    } finally {
      store.setGenerating(false);
    }
  }, []);

  const persistDiagram = useCallback(async (id: string, scene: ExcalidrawScene, title?: string) => {
    const store = useDiagramStore.getState();
    store.setSaving(true);
    store.setError(undefined);
    try {
      const diagram = await saveDiagram(id, scene, title);
      store.setActiveDiagram(diagram);
      return diagram;
    } catch (error) {
      store.setError(error instanceof Error ? error.message : "Failed to save diagram");
      throw error;
    } finally {
      store.setSaving(false);
    }
  }, []);

  const exportDiagramJson = useCallback(async (id: string) => getDiagramExport(id), []);

  return {
    diagrams,
    activeDiagram,
    draftScene,
    loading,
    saving,
    generating,
    error,
    setDraftScene,
    loadDiagrams,
    loadDiagram,
    generateDiagram,
    persistDiagram,
    exportDiagramJson
  };
}
