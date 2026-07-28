import type { AgentRuntime, MemoryRecord, OptimizationRecommendation, PlatformSnapshot, ReasoningTrace } from "../../types/platform";

export type CopilotMode = "workspace" | "workflows" | "debug" | "memory" | "agents" | "recommendations";

export type CopilotRole = "user" | "assistant" | "system" | "agent";

export type CopilotSlashCommand = "/workflow" | "/agent" | "/memory" | "/runtime" | "/search" | "/help";

export type CopilotMention = "@Runtime" | "@Security" | "@Planner" | "@Memory" | "@Policy";

export type CopilotAttachment = {
  id: string;
  name: string;
  size: number;
  type: string;
};

export type CopilotMessage = {
  id: string;
  role: CopilotRole;
  content: string;
  createdAt: string;
  mode: CopilotMode;
  agentName?: string;
  streaming?: boolean;
  citations?: Array<{ id: string; title: string; source: string }>;
  attachments?: CopilotAttachment[];
  slashCommand?: CopilotSlashCommand;
  mentions?: CopilotMention[];
  liked?: boolean;
  disliked?: boolean;
};

export type CopilotSession = {
  id: string;
  title: string;
  tenantId: string;
  workflowId?: string;
  mode: CopilotMode;
  shared: boolean;
  participants: string[];
  updatedAt: string;
  createdAt?: string;
  pinned?: boolean;
  favorite?: boolean;
};

export type CopilotContext = {
  tenantId: string;
  tenantName: string;
  rbacProfile: string;
  workflowId: string;
  executionId?: string;
  replayCursor?: number;
  activeAgents: AgentRuntime[];
  memories: MemoryRecord[];
  recommendations: OptimizationRecommendation[];
  traces: ReasoningTrace[];
};

export type CopilotStreamRequest = {
  sessionId: string;
  message: string;
  mode: CopilotMode;
  context: CopilotContext;
};

export type CopilotRecommendation = OptimizationRecommendation & {
  action: string;
  confidence: number;
};

export function createCopilotContext(snapshot: PlatformSnapshot): CopilotContext {
  return {
    tenantId: snapshot.tenant.id,
    tenantName: snapshot.tenant.name,
    rbacProfile: snapshot.tenant.rbacProfile,
    workflowId: "customer-resolution",
    activeAgents: snapshot.agents,
    memories: snapshot.memories,
    recommendations: snapshot.recommendations,
    traces: snapshot.traces
  };
}
