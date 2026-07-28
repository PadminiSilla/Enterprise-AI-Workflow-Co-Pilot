export type GoldenPathStepId =
  | "authenticate"
  | "open-copilot"
  | "generate-workflow"
  | "load-builder"
  | "save-workflow"
  | "publish-marketplace"
  | "execute-workflow"
  | "runtime-processing"
  | "event-bus"
  | "observability"
  | "memory"
  | "planning"
  | "copilot-summary";

export type GoldenPathStep = {
  id: GoldenPathStepId;
  label: string;
  surface: string;
  status: "pending" | "running" | "complete";
  detail: string;
};

export type DemoWorkflowNode = {
  id: string;
  label: string;
  kind: string;
  status: "queued" | "running" | "waiting" | "succeeded";
  owner: string;
};

export type GoldenPathDataset = {
  demoId: string;
  prompt: string;
  actor: {
    email: string;
    role: string;
    tenant: string;
  };
  steps: GoldenPathStep[];
  workflow: {
    id: string;
    name: string;
    description: string;
    nodes: DemoWorkflowNode[];
    edges: Array<{ source: string; target: string }>;
  };
  marketplace: {
    listingId: string;
    category: string;
    governance: string;
    version: string;
  };
  execution: {
    id: string;
    status: "queued" | "running" | "succeeded";
    startedAt: string;
    durationMs: number;
    metrics: {
      p95LatencyMs: number;
      agentCalls: number;
      memoryWrites: number;
      eventsEmitted: number;
      costUsd: number;
    };
  };
  events: Array<{
    id: string;
    timestamp: string;
    type: string;
    service: string;
    payload: string;
  }>;
  traces: Array<{
    id: string;
    service: string;
    operation: string;
    durationMs: number;
    status: "ok" | "pending" | "error";
  }>;
  memories: Array<{
    id: string;
    title: string;
    summary: string;
    entities: string[];
  }>;
  recommendations: Array<{
    id: string;
    title: string;
    severity: "low" | "medium" | "high" | "critical";
    expectedImpact: string;
  }>;
  summary: string;
};

const apiBase = process.env.NEXT_PUBLIC_API_GATEWAY_URL ?? "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${apiBase}/api/v1/demo/golden-path${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...(options.headers ?? {})
    },
    cache: "no-store"
  });
  if (!response.ok) throw new Error(`Golden path request failed: ${response.status}`);
  const payload = await response.json();
  return (payload.data ?? payload) as T;
}

export async function getGoldenPathDataset() {
  return request<GoldenPathDataset>("");
}

export async function runGoldenPathAction(action: GoldenPathStepId, body?: unknown) {
  return request<GoldenPathDataset>(`/${action}`, {
    method: "POST",
    body: body ? JSON.stringify(body) : "{}"
  });
}
