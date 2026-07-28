"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getGoldenPathDataset, runGoldenPathAction, type GoldenPathStepId } from "../services/golden-path-api";

export function useGoldenPathDemo() {
  return useQuery({
    queryKey: ["golden-path-demo"],
    queryFn: getGoldenPathDataset,
    staleTime: 10_000
  });
}

export function useGoldenPathAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ action, body }: { action: GoldenPathStepId; body?: unknown }) => runGoldenPathAction(action, body),
    onSuccess: (data) => {
      queryClient.setQueryData(["golden-path-demo"], data);
    }
  });
}
