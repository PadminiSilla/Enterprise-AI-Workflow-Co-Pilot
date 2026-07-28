export type ExecutionStatus = "queued" | "running" | "succeeded" | "failed" | "retrying" | "cancelled";

export type WorkflowNodeStatus = ExecutionStatus | "blocked" | "idle";

export type WorkflowNode = {
  id: string;
  label: string;
  type: "trigger" | "agent" | "tool" | "condition" | "human" | "output";
  status: WorkflowNodeStatus;
  agentId?: string;
  durationMs?: number;
  retries?: number;
  error?: string;
};

export type WorkflowEdge = {
  id: string;
  source: string;
  target: string;
  status: "pending" | "active" | "complete" | "failed";
  label?: string;
};

export type WorkflowGraph = {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
};

export type ExecutionStep = {
  id: string;
  name: string;
  status: ExecutionStatus;
  startedAt: string;
  endedAt?: string;
  durationMs: number;
  retries: number;
  agent?: string;
  metrics: {
    tokens: number;
    costUsd: number;
    latencyMs: number;
  };
  failureReason?: string;
};

export type ExecutionLog = {
  id: string;
  timestamp: string;
  level: "debug" | "info" | "warn" | "error";
  message: string;
  correlationId: string;
  stepId?: string;
};

export type Execution = {
  id: string;
  tenantId: string;
  workflowName: string;
  status: ExecutionStatus;
  startedAt: string;
  updatedAt: string;
  correlationId: string;
  graph: WorkflowGraph;
  steps: ExecutionStep[];
  logs: ExecutionLog[];
  reasoning: ReasoningTrace[];
};

export type EventRecord = {
  id: string;
  tenantId: string;
  timestamp: string;
  source: "universal-event-bus-service" | "workflow-runtime-engine" | "agent-registry-service" | "analytics-service";
  type: string;
  severity: "debug" | "info" | "warn" | "error";
  executionId?: string;
  traceId?: string;
  correlationId: string;
  payload: Record<string, unknown>;
};

export type TraceSpan = {
  id: string;
  traceId: string;
  parentId?: string;
  service: string;
  operation: string;
  status: "ok" | "error" | "pending";
  startedAt: string;
  durationMs: number;
  attributes: Record<string, string | number | boolean>;
  children?: TraceSpan[];
};

export type AgentActivity = {
  id: string;
  name: string;
  tenantId: string;
  status: "idle" | "thinking" | "executing" | "waiting" | "failed";
  currentExecutionId?: string;
  queueDepth: number;
  successRate: number;
  avgLatencyMs: number;
  tokensPerMinute: number;
  lastHeartbeat: string;
};

export type RuntimeMetric = {
  label: string;
  value: string;
  delta: string;
  tone: "good" | "warn" | "bad" | "neutral";
};

export type RuntimeAnalytics = {
  metrics: RuntimeMetric[];
  throughput: Array<{ time: string; executions: number; failures: number; retries: number }>;
  latencyBands: Array<{ band: string; count: number }>;
  tenantBreakdown: Array<{ tenant: string; executions: number; errorRate: number }>;
};

export type ReasoningTrace = {
  id: string;
  agent: string;
  timestamp: string;
  phase: "plan" | "retrieve" | "tool" | "critique" | "final";
  summary: string;
  confidence: number;
  tokens: number;
};

export type ReplayState = {
  isPlaying: boolean;
  cursor: number;
  speed: 0.5 | 1 | 2 | 4;
};

export type ObservabilitySnapshot = {
  executions: Execution[];
  events: EventRecord[];
  traces: TraceSpan[];
  agents: AgentActivity[];
  analytics: RuntimeAnalytics;
};
