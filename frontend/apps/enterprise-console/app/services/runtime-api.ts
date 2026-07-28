import { platformSample } from "./platform-sample";

export type ServiceHealth = {
  id: string;
  name: string;
  url: string;
  status: "healthy" | "degraded" | "offline";
  latencyMs: number;
  version: string;
  dependencies: string[];
};

export type RuntimeEvent = {
  id: string;
  stream: string;
  type: string;
  service: string;
  timestamp: string;
  severity: "info" | "warning" | "critical";
  payload: string;
};

export type KubernetesWorkload = {
  name: string;
  namespace: string;
  kind: "Deployment" | "StatefulSet" | "Job";
  ready: string;
  restarts: number;
  image: string;
  health: "healthy" | "degraded" | "offline";
};

export type PlatformRuntimeSnapshot = {
  generatedAt: string;
  services: ServiceHealth[];
  events: RuntimeEvent[];
  workloads: KubernetesWorkload[];
  deployments: Array<{
    environment: string;
    url: string;
    revision: string;
    status: "ready" | "progressing" | "blocked";
    namespace: string;
  }>;
  observability: {
    grafanaUrl: string;
    prometheusUrl: string;
    tracesPerMinute: number;
    errorBudgetRemaining: number;
    p95LatencyMs: number;
  };
};

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

const fallbackRuntime: PlatformRuntimeSnapshot = {
  generatedAt: new Date().toISOString(),
  services: [
    { id: "orchestration-bff", name: "orchestration-bff-service", url: "http://localhost:8080", status: "healthy", latencyMs: 42, version: "0.1.0-local", dependencies: ["auth-service", "workflow-runtime-engine", "universal-event-bus-service"] },
    { id: "auth", name: "auth-service", url: "http://localhost:8101", status: "healthy", latencyMs: 38, version: "0.1.0-local", dependencies: ["postgres", "redis"] },
    { id: "authorization", name: "authorization-service", url: "http://localhost:8102", status: "healthy", latencyMs: 44, version: "0.1.0-local", dependencies: ["auth-service"] },
    { id: "runtime", name: "workflow-runtime-engine", url: "http://localhost:8120", status: "healthy", latencyMs: platformSample.workflows.p95LatencyMs, version: "0.1.0-local", dependencies: ["redis", "event-bus"] },
    { id: "compiler", name: "workflow-compiler-service", url: "http://localhost:8121", status: "healthy", latencyMs: 118, version: "0.1.0-local", dependencies: ["shared"] },
    { id: "event-bus", name: "universal-event-bus-service", url: "http://localhost:8110", status: "healthy", latencyMs: 21, version: "0.1.0-local", dependencies: ["redis", "nats"] },
    { id: "agent-registry", name: "agent-registry-service", url: "http://localhost:8111", status: "degraded", latencyMs: 184, version: "0.1.0-local", dependencies: ["redis"] },
    { id: "collaboration", name: "realtime-collaboration-service", url: "http://localhost:8104", status: "healthy", latencyMs: 28, version: "0.1.0-local", dependencies: ["redis"] },
    { id: "memory", name: "ai-memory-knowledge-graph-service", url: "http://localhost:8130", status: "healthy", latencyMs: 96, version: "0.1.0-local", dependencies: ["postgres", "opensearch"] },
    { id: "planning", name: "autonomous-planning-optimization-engine", url: "http://localhost:8140", status: "healthy", latencyMs: 132, version: "0.1.0-local", dependencies: ["workflow-runtime-engine", "agent-registry-service"] }
  ],
  events: [
    { id: "evt-1", stream: "workflow.executions", type: "workflow.started", service: "workflow-runtime-engine", timestamp: "10:24:12", severity: "info", payload: "customer-resolution started for tenant-acme" },
    { id: "evt-2", stream: "agent.activity", type: "agent.degraded", service: "agent-registry-service", timestamp: "10:24:19", severity: "warning", payload: "Compliance Reviewer queue depth crossed threshold" },
    { id: "evt-3", stream: "memory.graph", type: "memory.retrieved", service: "ai-memory-knowledge-graph-service", timestamp: "10:24:22", severity: "info", payload: "3 policy memories attached to execution trace" },
    { id: "evt-4", stream: "collaboration.sessions", type: "presence.joined", service: "realtime-collaboration-service", timestamp: "10:24:31", severity: "info", payload: "sre.lead joined workflow studio" }
  ],
  workloads: [
    { name: "enterprise-console", namespace: "enterprise-ai", kind: "Deployment", ready: "3/3", restarts: 0, image: "frontend:local", health: "healthy" },
    { name: "orchestration-bff-service", namespace: "enterprise-ai", kind: "Deployment", ready: "2/2", restarts: 0, image: "orchestration-bff-service:local", health: "healthy" },
    { name: "workflow-runtime-engine", namespace: "enterprise-ai", kind: "Deployment", ready: "2/2", restarts: 1, image: "workflow-runtime-engine:local", health: "healthy" },
    { name: "postgres", namespace: "enterprise-data", kind: "StatefulSet", ready: "1/1", restarts: 0, image: "postgres:16-alpine", health: "healthy" },
    { name: "opensearch", namespace: "enterprise-data", kind: "StatefulSet", ready: "1/1", restarts: 0, image: "opensearch:2", health: "healthy" }
  ],
  deployments: [
    { environment: "local", url: "http://platform.local", revision: "workspace", status: "ready", namespace: "enterprise-local" },
    { environment: "preview", url: "https://pr-142.platform.company.ai", revision: "pr-142", status: "progressing", namespace: "preview-pr-142" },
    { environment: "staging", url: "https://staging.platform.company.ai", revision: "main-20260529", status: "ready", namespace: "enterprise-staging" }
  ],
  observability: {
    grafanaUrl: "http://localhost:3001",
    prometheusUrl: "http://localhost:9090",
    tracesPerMinute: 1840,
    errorBudgetRemaining: 92.4,
    p95LatencyMs: platformSample.workflows.p95LatencyMs
  }
};

export async function getRuntimeSnapshot(): Promise<PlatformRuntimeSnapshot> {
  try {
    const response = await fetch(`${apiBase}/api/v1/platform/runtime`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Runtime snapshot failed: ${response.status}`);
    const payload = await response.json();
    return payload.data ?? payload;
  } catch {
    return fallbackRuntime;
  }
}
