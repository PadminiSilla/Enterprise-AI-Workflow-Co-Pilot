export type WorkflowStepType =
  | "agent"
  | "condition"
  | "trigger"
  | "webhook"
  | "ai-task"
  | "human-review"
  | "approval"
  | "delay"
  | "loop"
  | "parallel";

export type ExecutionStatus =
  | "pending"
  | "running"
  | "waiting"
  | "completed"
  | "failed"
  | "cancelled"
  | "rolled_back";

export type StepStatus = "pending" | "running" | "waiting" | "completed" | "failed" | "skipped" | "cancelled";

export type WorkflowEventType =
  | "workflow.started"
  | "workflow.completed"
  | "workflow.failed"
  | "workflow.cancelled"
  | "workflow.resumed"
  | "workflow.rollback.started"
  | "workflow.rollback.completed"
  | "step.started"
  | "step.completed"
  | "step.failed"
  | "step.waiting"
  | "step.skipped";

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

export interface WorkflowStep {
  id: string;
  name: string;
  type: WorkflowStepType;
  dependencies: string[];
  next: string[];
  branches?: Record<string, string>;
  config: Record<string, unknown>;
  retryPolicy: RetryPolicy;
  timeout: TimeoutConfig;
  rollback: RollbackConfig;
  metadata?: Record<string, unknown>;
}

export interface ExecutableWorkflow {
  workflowId: string;
  name: string;
  version: string;
  steps: WorkflowStep[];
  execution: {
    entrypoints: string[];
    ordering: string[];
    engineTargets?: string[];
    supportsMultiAgent?: boolean;
  };
  metadata?: Record<string, unknown>;
}

export interface ExecutionContext {
  tenantId: string;
  ownerId?: string;
  correlationId: string;
  input: Record<string, unknown>;
  variables: Record<string, unknown>;
}

export interface StepExecutionState {
  stepId: string;
  status: StepStatus;
  attempts: number;
  output?: unknown;
  error?: string;
  startedAt?: string;
  completedAt?: string;
}

export interface WorkflowExecution {
  executionId: string;
  workflowId: string;
  workflowVersion: string;
  status: ExecutionStatus;
  currentSteps: string[];
  completedSteps: string[];
  failedStepId?: string;
  context: ExecutionContext;
  workflow: ExecutableWorkflow;
  steps: Record<string, StepExecutionState>;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowEvent {
  id: string;
  tenantId: string;
  executionId: string;
  workflowId: string;
  type: WorkflowEventType;
  stepId?: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
