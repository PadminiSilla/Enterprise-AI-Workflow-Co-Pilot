"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getWorkspaceSnapshot, inviteWorkspaceMember, promoteEnvironment, rotateApiKey } from "../services/workspace-api";

export function useWorkspaceManagement() {
  return useQuery({
    queryKey: ["workspace-management"],
    queryFn: getWorkspaceSnapshot,
    staleTime: 15_000,
    refetchInterval: 30_000
  });
}

export function useInviteWorkspaceMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: inviteWorkspaceMember,
    onSuccess: (data) => queryClient.setQueryData(["workspace-management"], data)
  });
}

export function usePromoteEnvironment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: promoteEnvironment,
    onSuccess: (data) => queryClient.setQueryData(["workspace-management"], data)
  });
}

export function useRotateApiKey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rotateApiKey,
    onSuccess: (data) => queryClient.setQueryData(["workspace-management"], data)
  });
}
