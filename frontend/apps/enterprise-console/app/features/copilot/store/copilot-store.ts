"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CopilotMessage, CopilotMode, CopilotSession } from "../types";

type CopilotState = {
  activeSessionId: string;
  mode: CopilotMode;
  input: string;
  isStreaming: boolean;
  sessions: CopilotSession[];
  messages: Record<string, CopilotMessage[]>;
  setMode: (mode: CopilotMode) => void;
  setInput: (input: string) => void;
  setStreaming: (isStreaming: boolean) => void;
  createSession: (mode?: CopilotMode) => string;
  setActiveSession: (sessionId: string) => void;
  updateSession: (sessionId: string, patch: Partial<CopilotSession>) => void;
  deleteSession: (sessionId: string) => void;
  addMessage: (sessionId: string, message: CopilotMessage) => void;
  updateMessage: (sessionId: string, messageId: string, patch: Partial<CopilotMessage>) => void;
};

const now = () => new Date().toISOString();

const memoryStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined
};

const initialSession: CopilotSession = {
  id: "copilot-session-primary",
  title: "Workflow operations room",
  tenantId: "tenant-acme",
  workflowId: "customer-resolution",
  mode: "workspace",
  shared: true,
  participants: ["Platform Admin", "Workflow Runtime", "Planning Agent"],
  updatedAt: now(),
  createdAt: now(),
  pinned: true,
  favorite: true
};

const initialMessages: CopilotMessage[] = [
  {
    id: "copilot-message-primary-assistant",
    role: "assistant",
    mode: "workspace",
    content:
      "I am ready with tenant context, runtime signals, memory records, and optimization recommendations for this workspace. Ask for workflow generation, incident diagnosis, memory search, or deployment planning.",
    createdAt: now(),
    agentName: "Operations Copilot",
    citations: [
      { id: "runtime-snapshot", title: "Runtime snapshot", source: "Platform telemetry" },
      { id: "memory-context", title: "Semantic memory context", source: "Tenant memory graph" }
    ]
  }
];

export const useCopilotStore = create<CopilotState>()(
  persist(
    (set, get) => ({
      activeSessionId: initialSession.id,
      mode: "workspace",
      input: "",
      isStreaming: false,
      sessions: [initialSession],
      messages: { [initialSession.id]: initialMessages },
      setMode: (mode) => set({ mode }),
      setInput: (input) => set({ input }),
      setStreaming: (isStreaming) => set({ isStreaming }),
      createSession: (mode = get().mode) => {
        const id = `copilot-session-${Date.now()}`;
        const session: CopilotSession = {
          id,
          title: `${mode.charAt(0).toUpperCase()}${mode.slice(1)} session`,
          tenantId: "tenant-acme",
          workflowId: "customer-resolution",
          mode,
          shared: false,
          participants: ["Platform Admin"],
          updatedAt: now(),
          createdAt: now(),
          pinned: false,
          favorite: false
        };
        set((state) => ({ sessions: [session, ...state.sessions], activeSessionId: id, messages: { ...state.messages, [id]: [] } }));
        return id;
      },
      setActiveSession: (activeSessionId) => set({ activeSessionId }),
      updateSession: (sessionId, patch) =>
        set((state) => ({
          sessions: state.sessions.map((session) => (session.id === sessionId ? { ...session, ...patch, updatedAt: now() } : session))
        })),
      deleteSession: (sessionId) =>
        set((state) => {
          let remaining = state.sessions.filter((session) => session.id !== sessionId);
          let messages = { ...state.messages };
          delete messages[sessionId];
          if (remaining.length === 0) {
            const id = `copilot-session-${Date.now()}`;
            const session: CopilotSession = {
              id,
              title: `${state.mode.charAt(0).toUpperCase()}${state.mode.slice(1)} session`,
              tenantId: "tenant-acme",
              workflowId: "customer-resolution",
              mode: state.mode,
              shared: false,
              participants: ["Platform Admin"],
              updatedAt: now(),
              createdAt: now(),
              pinned: false,
              favorite: false
            };
            remaining = [session];
            messages = { [id]: [] };
          }
          const nextActive = state.activeSessionId === sessionId ? remaining[0].id : state.activeSessionId;
          return { sessions: remaining, activeSessionId: nextActive, messages };
        }),
      addMessage: (sessionId, message) =>
        set((state) => ({
          messages: { ...state.messages, [sessionId]: [...(state.messages[sessionId] ?? []), message] },
          sessions: state.sessions.map((session) => (session.id === sessionId ? { ...session, updatedAt: now() } : session))
        })),
      updateMessage: (sessionId, messageId, patch) =>
        set((state) => ({
          messages: {
            ...state.messages,
            [sessionId]: (state.messages[sessionId] ?? []).map((message) => (message.id === messageId ? { ...message, ...patch } : message))
          }
        }))
    }),
    {
      name: "enterprise-copilot-store",
      storage: createJSONStorage(() => (typeof window === "undefined" ? memoryStorage : window.localStorage)),
      partialize: (state) => ({
        activeSessionId: state.activeSessionId,
        mode: state.mode,
        sessions: state.sessions,
        messages: state.messages
      })
    }
  )
);
