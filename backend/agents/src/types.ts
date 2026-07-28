export type AgentId =
  | "orchestrator-agent"
  | "research-agent"
  | "summarizer-agent"
  | "planning-agent"
  | "execution-agent";

export type AgentMessage = {
  id: string;
  workflowRunId: string;
  tenantId: string;
  from: AgentId | "user" | "system";
  to: AgentId;
  type: "task" | "handoff" | "result" | "error";
  content: string;
  context?: Record<string, unknown>;
  createdAt: string;
};

export type AgentExecutionLog = {
  id: string;
  workflowRunId: string;
  agentId: AgentId;
  status: "queued" | "running" | "completed" | "failed" | "retrying";
  input: string;
  output?: string;
  error?: string;
  attempts: number;
  startedAt?: string;
  completedAt?: string;
};

export type AgentContext = {
  tenantId: string;
  workflowRunId: string;
  memory: WorkspaceMemory;
  signal?: AbortSignal;
};

export type WorkspaceMemory = {
  facts: string[];
  decisions: string[];
  artifacts: Record<string, unknown>;
};

export type AgentResult = {
  content: string;
  handoffs?: AgentMessage[];
  artifacts?: Record<string, unknown>;
};

export type AgentDefinition = {
  id: AgentId;
  displayName: string;
  role: string;
  maxAttempts: number;
  promptTemplate: string;
  execute: (message: AgentMessage, context: AgentContext) => Promise<AgentResult>;
};

export type WorkflowDefinition = {
  id: string;
  name: string;
  description: string;
  entryAgent: AgentId;
  steps: Array<{
    id: string;
    agent: AgentId;
    instruction: string;
    dependsOn?: string[];
  }>;
};
