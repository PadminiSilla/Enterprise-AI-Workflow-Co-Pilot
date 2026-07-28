export type RiskLevel = "low" | "medium" | "high" | "critical";
export type WorkflowNodeKind = "trigger" | "agent" | "tool" | "decision" | "approval" | "memory" | "event";
export type WorkflowRunStatus = "queued" | "running" | "succeeded" | "failed" | "waiting";

export interface TenantContext {
  id: string;
  name: string;
  plan: "enterprise" | "regulated" | "platform";
  region: string;
  rbacProfile: string;
}

export interface WorkflowNode {
  id: string;
  label: string;
  kind: WorkflowNodeKind;
  owner: string;
  status: WorkflowRunStatus;
  latencyMs: number;
  cost: number;
  risk: RiskLevel;
  capabilities: string[];
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  installs: number;
  rating: number;
  governance: RiskLevel;
  estimatedSavings: string;
}

export interface AgentRuntime {
  id: string;
  name: string;
  type: string;
  status: "online" | "degraded" | "offline";
  successRate: number;
  p95LatencyMs: number;
  queueDepth: number;
  costPerRun: number;
  capabilities: string[];
}

export interface MemoryRecord {
  id: string;
  title: string;
  source: string;
  semanticScore: number;
  updatedAt: string;
  entities: string[];
  summary: string;
}

export interface OptimizationRecommendation {
  id: string;
  workflowId: string;
  type: string;
  severity: RiskLevel;
  title: string;
  description: string;
  expectedImpact: {
    costDelta?: number;
    latencyDeltaMs?: number;
    reliabilityDelta?: number;
  };
}

export interface ApprovalItem {
  id: string;
  title: string;
  requester: string;
  workflowId: string;
  policy: string;
  risk: RiskLevel;
  dueAt: string;
  status: "pending" | "approved" | "rejected";
}

export interface GovernanceSignal {
  id: string;
  title: string;
  domain: "access" | "data" | "model" | "workflow" | "audit";
  severity: RiskLevel;
  owner: string;
  openFindings: number;
  trend: number;
}

export interface ReasoningTrace {
  id: string;
  step: string;
  observation: string;
  decision: string;
  confidence: number;
  timestamp: string;
}

export interface PlatformSnapshot {
  tenant: TenantContext;
  workflows: {
    nodes: WorkflowNode[];
    edges: WorkflowEdge[];
    activeRuns: number;
    successRate: number;
    costToday: number;
    p95LatencyMs: number;
  };
  agents: AgentRuntime[];
  memories: MemoryRecord[];
  marketplace: WorkflowTemplate[];
  recommendations: OptimizationRecommendation[];
  approvals: ApprovalItem[];
  governance: GovernanceSignal[];
  traces: ReasoningTrace[];
}
