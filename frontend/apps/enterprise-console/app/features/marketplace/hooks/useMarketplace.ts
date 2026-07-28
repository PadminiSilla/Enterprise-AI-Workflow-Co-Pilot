"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deployTemplate, getMarketplaceSnapshot, getMarketplaceTemplate, importTemplate, publishTemplate } from "../services/marketplace-service";
import type { PublishingDraft } from "../types";

export function useMarketplaceSnapshot() {
  return useQuery({ queryKey: ["marketplace"], queryFn: getMarketplaceSnapshot, staleTime: 20000 });
}

export function useMarketplaceTemplate(id: string) {
  return useQuery({ queryKey: ["marketplace", "template", id], queryFn: () => getMarketplaceTemplate(id), staleTime: 20000 });
}

export function useImportTemplate() {
  return useMutation({ mutationFn: importTemplate });
}

export function useDeployTemplate() {
  return useMutation({ mutationFn: deployTemplate });
}

export function usePublishTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: PublishingDraft) => publishTemplate(draft),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["marketplace"] })
  });
}
