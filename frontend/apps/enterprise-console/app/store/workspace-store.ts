"use client";

import { create } from "zustand";
import type { WorkflowNode } from "../types/platform";

type WorkspaceState = {
  activeTenantId: string;
  activeWorkflowId: string;
  selectedNodeId?: string;
  copilotPrompt: string;
  builderNodes: WorkflowNode[];
  setActiveTenantId: (tenantId: string) => void;
  setSelectedNodeId: (nodeId?: string) => void;
  setCopilotPrompt: (prompt: string) => void;
  setBuilderNodes: (nodes: WorkflowNode[]) => void;
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  activeTenantId: "tenant-acme",
  activeWorkflowId: "customer-resolution",
  copilotPrompt: "Create a governed customer resolution workflow with memory lookup and approval gates.",
  builderNodes: [],
  setActiveTenantId: (activeTenantId) => set({ activeTenantId }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setCopilotPrompt: (copilotPrompt) => set({ copilotPrompt }),
  setBuilderNodes: (builderNodes) => set({ builderNodes })
}));
