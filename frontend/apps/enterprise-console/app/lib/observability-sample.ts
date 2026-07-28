import type { AgentActivity, EventRecord, Execution, RuntimeAnalytics, TraceSpan } from "../types/observability";

const now = new Date("2026-05-27T08:45:00.000Z");
const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60000).toISOString();

export const sampleExecutions: Execution[] = [
  {
    id: "exec-7429",
    tenantId: "tenant-finance",
    workflowName: "Credit Risk Review",
    status: "running",
    startedAt: minutesAgo(18),
    updatedAt: minutesAgo(1),
    correlationId: "corr-risk-7d21",
    graph: {
      nodes: [
        { id: "trigger", label: "Policy trigger", type: "trigger", status: "succeeded", durationMs: 420 },
        { id: "extract", label: "Document extraction", type: "tool", status: "succeeded", durationMs: 8200 },
        { id: "risk-agent", label: "Risk agent", type: "agent", status: "running", agentId: "agent-risk", durationMs: 41200 },
        { id: "compliance", label: "Compliance gate", type: "condition", status: "retrying", durationMs: 16000, retries: 1 },
        { id: "approval", label: "Human approval", type: "human", status: "idle" },
        { id: "publish", label: "Publish decision", type: "output", status: "blocked" }
      ],
      edges: [
        { id: "e1", source: "trigger", target: "extract", status: "complete" },
        { id: "e2", source: "extract", target: "risk-agent", status: "complete" },
        { id: "e3", source: "risk-agent", target: "compliance", status: "active", label: "risk profile" },
        { id: "e4", source: "compliance", target: "approval", status: "pending" },
        { id: "e5", source: "approval", target: "publish", status: "pending" }
      ]
    },
    steps: [
      { id: "trigger", name: "Policy trigger", status: "succeeded", startedAt: minutesAgo(18), endedAt: minutesAgo(18), durationMs: 420, retries: 0, metrics: { tokens: 0, costUsd: 0, latencyMs: 420 } },
      { id: "extract", name: "Document extraction", status: "succeeded", startedAt: minutesAgo(17), endedAt: minutesAgo(16), durationMs: 8200, retries: 0, agent: "Extractor", metrics: { tokens: 1800, costUsd: 0.12, latencyMs: 8200 } },
      { id: "risk-agent", name: "Risk agent reasoning", status: "running", startedAt: minutesAgo(15), durationMs: 41200, retries: 0, agent: "Risk agent", metrics: { tokens: 12400, costUsd: 1.84, latencyMs: 41200 } },
      { id: "compliance", name: "Compliance evidence check", status: "retrying", startedAt: minutesAgo(5), durationMs: 16000, retries: 1, agent: "Compliance agent", metrics: { tokens: 4300, costUsd: 0.61, latencyMs: 16000 }, failureReason: "Regulatory evidence source timeout" }
    ],
    logs: [
      { id: "log-1", timestamp: minutesAgo(17), level: "info", message: "Workflow accepted by runtime engine", correlationId: "corr-risk-7d21" },
      { id: "log-2", timestamp: minutesAgo(5), level: "warn", message: "Compliance source timeout, retry scheduled", correlationId: "corr-risk-7d21", stepId: "compliance" },
      { id: "log-3", timestamp: minutesAgo(1), level: "info", message: "Agent reasoning stream active", correlationId: "corr-risk-7d21", stepId: "risk-agent" }
    ],
    reasoning: [
      { id: "reason-1", agent: "Risk agent", timestamp: minutesAgo(13), phase: "plan", summary: "Classify exposure, retrieve policy clauses, compare exceptions.", confidence: 0.82, tokens: 1200 },
      { id: "reason-2", agent: "Risk agent", timestamp: minutesAgo(9), phase: "retrieve", summary: "Found three matching risk clauses and one stale evidence record.", confidence: 0.74, tokens: 4200 },
      { id: "reason-3", agent: "Compliance agent", timestamp: minutesAgo(4), phase: "critique", summary: "Retry required because source evidence did not meet freshness threshold.", confidence: 0.68, tokens: 900 }
    ]
  },
  {
    id: "exec-7401",
    tenantId: "tenant-retail",
    workflowName: "Supplier Exception Triage",
    status: "failed",
    startedAt: minutesAgo(44),
    updatedAt: minutesAgo(31),
    correlationId: "corr-supplier-3ab8",
    graph: {
      nodes: [
        { id: "trigger", label: "Webhook", type: "trigger", status: "succeeded", durationMs: 180 },
        { id: "classify", label: "Classifier", type: "agent", status: "succeeded", durationMs: 11900 },
        { id: "erp", label: "ERP lookup", type: "tool", status: "failed", durationMs: 30000, retries: 3, error: "ERP connector returned 503" },
        { id: "notify", label: "Notify owner", type: "output", status: "blocked" }
      ],
      edges: [
        { id: "r1", source: "trigger", target: "classify", status: "complete" },
        { id: "r2", source: "classify", target: "erp", status: "failed" },
        { id: "r3", source: "erp", target: "notify", status: "pending" }
      ]
    },
    steps: [
      { id: "trigger", name: "Webhook intake", status: "succeeded", startedAt: minutesAgo(44), endedAt: minutesAgo(44), durationMs: 180, retries: 0, metrics: { tokens: 0, costUsd: 0, latencyMs: 180 } },
      { id: "classify", name: "Classify exception", status: "succeeded", startedAt: minutesAgo(43), endedAt: minutesAgo(42), durationMs: 11900, retries: 0, agent: "Triage agent", metrics: { tokens: 2900, costUsd: 0.36, latencyMs: 11900 } },
      { id: "erp", name: "ERP supplier lookup", status: "failed", startedAt: minutesAgo(42), endedAt: minutesAgo(31), durationMs: 30000, retries: 3, metrics: { tokens: 0, costUsd: 0, latencyMs: 30000 }, failureReason: "ERP connector returned 503 after retry budget was exhausted" }
    ],
    logs: [
      { id: "log-4", timestamp: minutesAgo(33), level: "error", message: "Retry budget exhausted for ERP supplier lookup", correlationId: "corr-supplier-3ab8", stepId: "erp" }
    ],
    reasoning: [
      { id: "reason-4", agent: "Triage agent", timestamp: minutesAgo(42), phase: "final", summary: "Supplier event requires ERP enrichment before routing.", confidence: 0.91, tokens: 2900 }
    ]
  }
];

export const sampleEvents: EventRecord[] = [
  { id: "evt-01", tenantId: "tenant-finance", timestamp: minutesAgo(1), source: "workflow-runtime-engine", type: "execution.step.updated", severity: "info", executionId: "exec-7429", traceId: "trace-7429", correlationId: "corr-risk-7d21", payload: { stepId: "risk-agent", status: "running" } },
  { id: "evt-02", tenantId: "tenant-finance", timestamp: minutesAgo(2), source: "universal-event-bus-service", type: "event.replay.window.created", severity: "debug", executionId: "exec-7429", traceId: "trace-7429", correlationId: "corr-risk-7d21", payload: { offset: 12882 } },
  { id: "evt-03", tenantId: "tenant-retail", timestamp: minutesAgo(31), source: "workflow-runtime-engine", type: "execution.failed", severity: "error", executionId: "exec-7401", traceId: "trace-7401", correlationId: "corr-supplier-3ab8", payload: { failedStep: "erp", retries: 3 } },
  { id: "evt-04", tenantId: "tenant-finance", timestamp: minutesAgo(3), source: "agent-registry-service", type: "agent.heartbeat", severity: "info", executionId: "exec-7429", traceId: "trace-7429", correlationId: "corr-risk-7d21", payload: { agentId: "agent-risk", status: "thinking" } }
];

export const sampleTraces: TraceSpan[] = [
  {
    id: "span-root-7429",
    traceId: "trace-7429",
    service: "workflow-runtime-engine",
    operation: "execute.workflow",
    status: "pending",
    startedAt: minutesAgo(18),
    durationMs: 103000,
    attributes: { executionId: "exec-7429", correlationId: "corr-risk-7d21" },
    children: [
      { id: "span-event", traceId: "trace-7429", parentId: "span-root-7429", service: "universal-event-bus-service", operation: "publish.execution.started", status: "ok", startedAt: minutesAgo(18), durationMs: 92, attributes: { partition: "tenant-finance" } },
      { id: "span-agent", traceId: "trace-7429", parentId: "span-root-7429", service: "agent-registry-service", operation: "invoke.risk-agent", status: "pending", startedAt: minutesAgo(15), durationMs: 41200, attributes: { model: "enterprise-reasoner", tokens: 12400 } },
      { id: "span-analytics", traceId: "trace-7429", parentId: "span-root-7429", service: "analytics-service", operation: "record.step.metrics", status: "ok", startedAt: minutesAgo(4), durationMs: 141, attributes: { latencyMs: 16000 } }
    ]
  },
  {
    id: "span-root-7401",
    traceId: "trace-7401",
    service: "workflow-runtime-engine",
    operation: "execute.workflow",
    status: "error",
    startedAt: minutesAgo(44),
    durationMs: 780000,
    attributes: { executionId: "exec-7401", correlationId: "corr-supplier-3ab8" },
    children: [
      { id: "span-erp", traceId: "trace-7401", parentId: "span-root-7401", service: "workflow-runtime-engine", operation: "connector.erp.lookup", status: "error", startedAt: minutesAgo(42), durationMs: 30000, attributes: { retries: 3, statusCode: 503 } }
    ]
  }
];

export const sampleAgents: AgentActivity[] = [
  { id: "agent-risk", name: "Risk agent", tenantId: "tenant-finance", status: "thinking", currentExecutionId: "exec-7429", queueDepth: 3, successRate: 98.2, avgLatencyMs: 18200, tokensPerMinute: 14800, lastHeartbeat: minutesAgo(1) },
  { id: "agent-compliance", name: "Compliance agent", tenantId: "tenant-finance", status: "waiting", currentExecutionId: "exec-7429", queueDepth: 1, successRate: 94.6, avgLatencyMs: 21100, tokensPerMinute: 9200, lastHeartbeat: minutesAgo(2) },
  { id: "agent-triage", name: "Triage agent", tenantId: "tenant-retail", status: "idle", queueDepth: 0, successRate: 96.1, avgLatencyMs: 9800, tokensPerMinute: 3200, lastHeartbeat: minutesAgo(1) },
  { id: "agent-research", name: "Research agent", tenantId: "tenant-health", status: "executing", currentExecutionId: "exec-7398", queueDepth: 5, successRate: 92.7, avgLatencyMs: 28600, tokensPerMinute: 21100, lastHeartbeat: minutesAgo(1) }
];

export const sampleAnalytics: RuntimeAnalytics = {
  metrics: [
    { label: "Live executions", value: "128", delta: "+12.4%", tone: "good" },
    { label: "P95 step latency", value: "28.4s", delta: "-6.1%", tone: "good" },
    { label: "Retry rate", value: "4.8%", delta: "+1.2%", tone: "warn" },
    { label: "Failure rate", value: "1.6%", delta: "-0.4%", tone: "neutral" }
  ],
  throughput: [
    { time: "08:00", executions: 88, failures: 2, retries: 9 },
    { time: "08:10", executions: 104, failures: 1, retries: 8 },
    { time: "08:20", executions: 96, failures: 3, retries: 12 },
    { time: "08:30", executions: 118, failures: 2, retries: 10 },
    { time: "08:40", executions: 128, failures: 2, retries: 11 }
  ],
  latencyBands: [
    { band: "<5s", count: 48 },
    { band: "5-15s", count: 72 },
    { band: "15-30s", count: 39 },
    { band: ">30s", count: 11 }
  ],
  tenantBreakdown: [
    { tenant: "Finance", executions: 412, errorRate: 1.2 },
    { tenant: "Retail", executions: 284, errorRate: 2.9 },
    { tenant: "Health", executions: 197, errorRate: 1.8 }
  ]
};
