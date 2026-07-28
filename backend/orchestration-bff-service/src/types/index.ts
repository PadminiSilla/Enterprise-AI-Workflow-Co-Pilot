export type TenantContext = {
  tenantId: string;
  userId: string;
  roles: string[];
  correlationId: string;
};

export type ServiceHealth = "healthy" | "degraded" | "unavailable";

export type WorkflowNodeDto = {
  id: string;
  label: string;
  type: string;
  status: string;
  owner?: string;
  latencyMs?: number;
  risk?: "low" | "medium" | "high" | "critical";
};

export type WorkflowEdgeDto = {
  id: string;
  source: string;
  target: string;
  label?: string;
};

export type WorkflowContextDto = {
  workflowId: string;
  tenantId: string;
  graph: { nodes: WorkflowNodeDto[]; edges: WorkflowEdgeDto[] };
  runtime: Record<string, unknown>;
  memory: Record<string, unknown>;
  authorization: Record<string, unknown>;
  recommendations: unknown[];
  collaboration: Record<string, unknown>;
  hydratedAt: string;
};

export type WorkspaceOverviewDto = {
  tenant: { id: string; name: string; rbacProfile: string };
  metrics: { activeRuns: number; successRate: number; p95LatencyMs: number; costToday: number };
  workflows: WorkflowContextDto[];
  agents: unknown[];
  approvals: unknown[];
  marketplace: unknown[];
  serviceHealth: Record<string, ServiceHealth>;
  generatedAt: string;
};

export type ExecutionTraceDto = {
  executionId: string;
  tenantId: string;
  workflowId: string;
  timeline: unknown[];
  events: unknown[];
  spans: unknown[];
  reasoning: unknown[];
  replay: { cursor: number; eventCount: number; suggestions: string[] };
  assembledAt: string;
};

export type CopilotContextDto = {
  tenant: { id: string; rbacProfile: string };
  workflow?: WorkflowContextDto;
  execution?: ExecutionTraceDto;
  memories: unknown[];
  recommendations: unknown[];
  agents: unknown[];
  collaboration: Record<string, unknown>;
  permissions: string[];
  assembledAt: string;
};

export type MarketplaceFeaturedDto = {
  templates: unknown[];
  agents: unknown[];
  collections: unknown[];
  recommendations: unknown[];
  generatedAt: string;
};

export type RealtimeEnvelope = {
  type: string;
  tenantId: string;
  correlationId: string;
  payload: unknown;
  timestamp: string;
};
