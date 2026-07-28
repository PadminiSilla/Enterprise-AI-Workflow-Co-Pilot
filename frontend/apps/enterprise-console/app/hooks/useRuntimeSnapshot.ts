"use client";

import { useQuery } from "@tanstack/react-query";
import { getRuntimeSnapshot } from "../services/runtime-api";

export function useRuntimeSnapshot() {
  return useQuery({
    queryKey: ["platform-runtime"],
    queryFn: getRuntimeSnapshot,
    refetchInterval: 15_000,
    staleTime: 5_000
  });
}
