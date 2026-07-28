export const supportedAgentKinds = [
  "diagram-agent",
  "research-agent",
  "summarizer-agent",
  "planning-agent",
  "meeting-agent",
  "email-agent",
  "workflow-agent",
  "analytics-agent"
] as const;

export type SupportedAgentKind = (typeof supportedAgentKinds)[number];
export type AgentStatus = "registered" | "active" | "draining" | "unhealthy" | "offline" | "deregistered";
export type HealthState = "healthy" | "degraded" | "unhealthy" | "unknown";

export interface AgentHealth {
  state: HealthState;
  lastHeartbeatAt?: string;
  heartbeatTtlMs: number;
  details: Record<string, unknown>;
}

export interface CostProfile {
  unit: "request" | "token" | "minute" | "job";
  estimatedCost: number;
  currency: string;
}

export interface PerformanceMetrics {
  successRate: number;
  averageLatencyMs: number;
  p95LatencyMs: number;
  currentLoad: number;
  maxConcurrency: number;
  weight: number;
}

export interface AgentMetadata {
  agentId: string;
  name: string;
  kind: SupportedAgentKind;
  version: string;
  capabilities: string[];
  status: AgentStatus;
  health: AgentHealth;
  tenantId: string;
  costProfile: CostProfile;
  performanceMetrics: PerformanceMetrics;
  endpoint?: string;
  region?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface ResolveAgentRequest {
  capability: string;
  tenantId: string;
  preferredVersion?: string;
  requiredVersion?: string;
  region?: string;
  strategy: "balanced" | "lowest-cost" | "lowest-latency" | "highest-success-rate";
  fallbackCapabilities: string[];
  excludeAgentIds: string[];
}

export interface ResolveAgentResult {
  agent: AgentMetadata;
  candidates: AgentMetadata[];
  strategy: string;
  failover: {
    available: boolean;
    agentIds: string[];
  };
}

export interface AgentEvent {
  id: string;
  type:
    | "agent.registered"
    | "agent.heartbeat"
    | "agent.deregistered"
    | "agent.health.changed"
    | "agent.resolved";
  agentId?: string;
  tenantId?: string;
  payload: Record<string, unknown>;
  timestamp: string;
}
