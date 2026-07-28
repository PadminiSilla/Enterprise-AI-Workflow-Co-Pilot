"use client";

import { create } from "zustand";
import type { RiskLevel } from "../../../types/platform";
import type { MarketplaceAssetKind, MarketplaceVisibility, PublishingDraft } from "../types";

type MarketplaceState = {
  query: string;
  category: string;
  kind: MarketplaceAssetKind | "all";
  visibility: MarketplaceVisibility | "all";
  selectedTemplateId?: string;
  publishingDraft: PublishingDraft;
  setQuery: (query: string) => void;
  setCategory: (category: string) => void;
  setKind: (kind: MarketplaceAssetKind | "all") => void;
  setVisibility: (visibility: MarketplaceVisibility | "all") => void;
  setSelectedTemplateId: (id?: string) => void;
  updateDraft: (patch: Partial<PublishingDraft>) => void;
};

export const useMarketplaceStore = create<MarketplaceState>((set) => ({
  query: "",
  category: "All",
  kind: "all",
  visibility: "all",
  publishingDraft: {
    name: "Governed workflow template",
    description: "Reusable workflow with semantic retrieval, approval controls, and runtime observability.",
    category: "Operations",
    visibility: "enterprise",
    tags: ["governance", "runtime", "memory"],
    governance: "medium" as RiskLevel
  },
  setQuery: (query) => set({ query }),
  setCategory: (category) => set({ category }),
  setKind: (kind) => set({ kind }),
  setVisibility: (visibility) => set({ visibility }),
  setSelectedTemplateId: (selectedTemplateId) => set({ selectedTemplateId }),
  updateDraft: (patch) => set((state) => ({ publishingDraft: { ...state.publishingDraft, ...patch } }))
}));
