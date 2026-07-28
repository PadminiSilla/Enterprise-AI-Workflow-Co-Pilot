"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { approveItem, generateWorkflow, getPlatformSnapshot, optimizeWorkflow } from "../services/platform-api";

export function usePlatformSnapshot() {
  return useQuery({
    queryKey: ["platform-snapshot"],
    queryFn: getPlatformSnapshot,
    staleTime: 20_000
  });
}

export function useGenerateWorkflow() {
  return useMutation({
    mutationFn: (prompt: string) => generateWorkflow(prompt)
  });
}

export function useOptimizeWorkflow() {
  return useMutation({
    mutationFn: optimizeWorkflow
  });
}

export function useApprovalAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approved }: { id: string; approved: boolean }) => approveItem(id, approved),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["platform-snapshot"] });
    }
  });
}
