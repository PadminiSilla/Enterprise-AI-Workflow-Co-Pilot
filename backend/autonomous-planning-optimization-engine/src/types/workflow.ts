export type WorkflowStepType = "agent" | "tool" | "decision" | "parallel" | "human" | "subworkflow";

export interface WorkflowStep {
  id: string;
  name: string;
  type: WorkflowStepType;
  agentType?: string;
  requiredCapabilities?: string[];
  dependencies?: string[];
  estimatedCost?: number;
  estimatedLatencyMs?: number;
  retryPolicy?: RetryPolicy;
  metadata?: Record<string, unknown>;
}

export interface RetryPolicy {
  attempts: number;
  backoffMs: number;
  strategy: "fixed" | "exponential" | "jitter";
}

export interface WorkflowDefinition {
  id: string;
  version?: string;
  tenantId?: string;
  objective?: string;
  steps: WorkflowStep[];
  constraints?: WorkflowConstraints;
  metadata?: Record<string, unknown>;
}

export interface WorkflowConstraints {
  maxCost?: number;
  maxLatencyMs?: number;
  requiredReliability?: number;
  preferParallelism?: boolean;
  complianceTags?: string[];
}

export interface AgentCandidate {
  id: string;
  name: string;
  type: string;
  capabilities: string[];
  successRate: number;
  averageLatencyMs: number;
  costPerExecution: number;
  currentLoad: number;
  metadata?: Record<string, unknown>;
}

export interface ExecutionMetric {
  workflowId: string;
  stepId?: string;
  agentId?: string;
  status: "succeeded" | "failed" | "retried" | "timeout" | "cancelled";
  latencyMs: number;
  cost: number;
  timestamp: string;
  errorCode?: string;
}

export interface PlannedStep extends WorkflowStep {
  selectedAgentId?: string;
  executionGroup: number;
  priority: number;
  riskScore: number;
  expectedCost: number;
  expectedLatencyMs: number;
  retryPolicy: RetryPolicy;
}

export interface WorkflowPlan {
  workflowId: string;
  planId: string;
  executionPath: PlannedStep[];
  parallelGroups: string[][];
  predictedCost: number;
  predictedLatencyMs: number;
  failureProbability: number;
  score: number;
  recommendations: Recommendation[];
  generatedAt: string;
  policy: "heuristic" | "learned-policy-hook";
}

export interface Recommendation {
  id: string;
  workflowId: string;
  type:
    | "parallelization"
    | "bottleneck"
    | "agent-selection"
    | "cost"
    | "latency"
    | "retry"
    | "repair"
    | "rl-policy";
  severity: "low" | "medium" | "high" | "critical";
  title: string;
  description: string;
  expectedImpact: {
    costDelta?: number;
    latencyDeltaMs?: number;
    reliabilityDelta?: number;
  };
  evidence: Record<string, unknown>;
  createdAt: string;
}

export interface SimulationResult {
  workflowId: string;
  simulationId: string;
  iterations: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  expectedCost: number;
  successProbability: number;
  bottlenecks: Array<{ stepId: string; contribution: number; reason: string }>;
  generatedAt: string;
}

export interface RepairPlan {
  workflowId: string;
  repairId: string;
  actions: Array<{
    type: "replace-agent" | "increase-retry" | "insert-fallback" | "split-step" | "reroute-dependency";
    stepId: string;
    reason: string;
    patch: Record<string, unknown>;
  }>;
  confidence: number;
  generatedAt: string;
}
