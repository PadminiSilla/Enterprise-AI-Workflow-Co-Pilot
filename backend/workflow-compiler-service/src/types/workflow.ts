export const nodeTypes = [
  "agent",
  "condition",
  "trigger",
  "webhook",
  "ai-task",
  "human-review",
  "approval",
  "delay",
  "loop",
  "parallel"
] as const;

export type WorkflowNodeType = (typeof nodeTypes)[number];

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
  strategy: "fixed" | "exponential";
  retryableErrors: string[];
}

export interface TimeoutConfig {
  timeoutMs: number;
  heartbeatMs?: number;
}

export interface RollbackConfig {
  enabled: boolean;
  strategy: "none" | "compensating-step" | "checkpoint";
  compensationStepId?: string;
}

export interface ObservabilityHooks {
  onStart: string[];
  onSuccess: string[];
  onFailure: string[];
  emitMetrics: boolean;
  trace: boolean;
}

export interface DiagramNode {
  id: string;
  type: WorkflowNodeType;
  label?: string;
  name?: string;
  config?: Record<string, unknown>;
  retryPolicy?: Partial<RetryPolicy>;
  timeout?: Partial<TimeoutConfig>;
  rollback?: Partial<RollbackConfig>;
  metadata?: Record<string, unknown>;
}

export interface DiagramEdge {
  id?: string;
  source: string;
  target: string;
  label?: string;
  condition?: string;
  metadata?: Record<string, unknown>;
}

export interface DiagramGraph {
  workflowId?: string;
  name?: string;
  version?: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  metadata?: Record<string, unknown>;
}

export interface ParsedGraph {
  workflowId: string;
  name: string;
  version: string;
  nodes: Map<string, DiagramNode>;
  edges: DiagramEdge[];
  incoming: Map<string, DiagramEdge[]>;
  outgoing: Map<string, DiagramEdge[]>;
  metadata: Record<string, unknown>;
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: WorkflowNodeType;
  dependencies: string[];
  next: string[];
  branches?: Record<string, string>;
  config: Record<string, unknown>;
  retryPolicy: RetryPolicy;
  timeout: TimeoutConfig;
  rollback: RollbackConfig;
  metadata: Record<string, unknown>;
  observability: ObservabilityHooks;
}

export interface ExecutableWorkflow {
  workflowId: string;
  name: string;
  version: string;
  schemaVersion: "2026-05";
  status: "compiled";
  steps: WorkflowStep[];
  execution: {
    entrypoints: string[];
    ordering: string[];
    engineTargets: Array<"native" | "langgraph" | "temporal" | "kubernetes-jobs">;
    supportsMultiAgent: boolean;
  };
  metadata: {
    compiledAt: string;
    compilerVersion: string;
    nodeCount: number;
    edgeCount: number;
    graphHash: string;
    tags: string[];
  } & Record<string, unknown>;
  observability: ObservabilityHooks;
}

export interface ValidationIssue {
  code: string;
  message: string;
  path?: string;
  severity: "error" | "warning";
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  workflowId?: string;
  ordering?: string[];
}
