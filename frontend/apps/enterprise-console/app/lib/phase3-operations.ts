export type OpsStatus = "healthy" | "warning" | "critical" | "running" | "idle" | "succeeded" | "failed";
export type OpsSeverity = "debug" | "info" | "warn" | "error";
export type OpsPriority = "low" | "medium" | "high" | "critical";

export type OpsMetric = {
  label: string;
  value: string;
  trend: "up" | "down" | "flat";
  delta: string;
  status: OpsStatus;
  sparkline: number[];
  updatedAt: string;
};

export type WorkflowExecution = {
  id: string;
  workflow: string;
  status: OpsStatus;
  currentStep: string;
  duration: string;
  assignedAgent: string;
  retries: number;
  progress: number;
  details: string[];
};

export type AgentHealthRow = {
  id: string;
  name: string;
  status: OpsStatus;
  cpu: number;
  memory: number;
  queueLength: number;
  activeTasks: number;
  responseTimeMs: number;
  lastHeartbeat: string;
};

export type OpsEvent = {
  id: string;
  timestamp: string;
  workflow: string;
  source: string;
  severity: OpsSeverity;
  eventType: string;
  status: OpsStatus;
};

export type DeploymentRow = {
  id: string;
  environment: string;
  version: string;
  status: OpsStatus;
  rollback: "Available" | "Unavailable";
  build: string;
  lastDeployment: string;
  health: string;
};

export type AiRecommendation = {
  id: string;
  title: string;
  priority: OpsPriority;
  confidence: number;
  businessImpact: string;
  reasoning: string;
  estimatedSavings: string;
  suggestedAction: string;
};

export const lastOpsUpdate = "2026-07-02 15:06 IST";

export const runtimeMetrics: OpsMetric[] = [
  { label: "Active Workflow Runs", value: "128", trend: "up", delta: "+12.4%", status: "healthy", sparkline: [42, 48, 51, 57, 61, 76, 83], updatedAt: lastOpsUpdate },
  { label: "Running Agents", value: "42", trend: "up", delta: "+6", status: "healthy", sparkline: [28, 30, 31, 35, 36, 39, 42], updatedAt: lastOpsUpdate },
  { label: "Queue Depth", value: "316", trend: "down", delta: "-8.1%", status: "warning", sparkline: [440, 421, 398, 372, 348, 329, 316], updatedAt: lastOpsUpdate },
  { label: "Success Rate", value: "98.4%", trend: "up", delta: "+0.7%", status: "healthy", sparkline: [94, 95, 96, 96, 97, 98, 98.4], updatedAt: lastOpsUpdate },
  { label: "Failure Rate", value: "1.6%", trend: "down", delta: "-0.4%", status: "healthy", sparkline: [3.2, 2.9, 2.4, 2.1, 1.9, 1.7, 1.6], updatedAt: lastOpsUpdate },
  { label: "Average Latency", value: "1.84s", trend: "down", delta: "-210ms", status: "healthy", sparkline: [2.4, 2.2, 2.1, 2.0, 1.96, 1.9, 1.84], updatedAt: lastOpsUpdate },
  { label: "Token Usage", value: "8.7M", trend: "up", delta: "+9.2%", status: "warning", sparkline: [5.8, 6.1, 6.4, 7.0, 7.6, 8.1, 8.7], updatedAt: lastOpsUpdate },
  { label: "Estimated Cost", value: "$4,812", trend: "down", delta: "-$386", status: "healthy", sparkline: [6.1, 5.9, 5.5, 5.3, 5.1, 4.9, 4.8], updatedAt: lastOpsUpdate },
  { label: "Active Executions", value: "73", trend: "flat", delta: "stable", status: "running", sparkline: [70, 74, 71, 73, 75, 72, 73], updatedAt: lastOpsUpdate }
];

export const workflowExecutions: WorkflowExecution[] = [
  {
    id: "exec-credit-risk",
    workflow: "Credit Risk Review",
    status: "running",
    currentStep: "Compliance evidence check",
    duration: "18m 42s",
    assignedAgent: "Compliance Reviewer",
    retries: 1,
    progress: 68,
    details: ["Risk classifier completed with 92% confidence.", "Evidence source retry scheduled.", "Human approval gate is waiting on fresh policy context."]
  },
  {
    id: "exec-incident",
    workflow: "Incident Response Automation",
    status: "running",
    currentStep: "Generate remediation plan",
    duration: "07m 16s",
    assignedAgent: "Runtime Strategist",
    retries: 0,
    progress: 52,
    details: ["Trace correlation completed.", "Dependency blast radius detected.", "Suggested rollback plan is being validated."]
  },
  {
    id: "exec-supplier",
    workflow: "Supplier Exception Triage",
    status: "failed",
    currentStep: "ERP supplier lookup",
    duration: "13m 08s",
    assignedAgent: "Triage Agent",
    retries: 3,
    progress: 74,
    details: ["ERP connector returned 503.", "Retry budget exhausted.", "Owner notification held until enrichment succeeds."]
  },
  {
    id: "exec-renewal",
    workflow: "Enterprise Renewal Copilot",
    status: "succeeded",
    currentStep: "Publish executive summary",
    duration: "04m 33s",
    assignedAgent: "Revenue Analyst",
    retries: 0,
    progress: 100,
    details: ["Opportunity risk summarized.", "Savings estimate attached.", "Renewal package published to workspace."]
  }
];

export const agentHealthRows: AgentHealthRow[] = [
  { id: "agent-runtime", name: "Runtime Strategist", status: "running", cpu: 63, memory: 71, queueLength: 12, activeTasks: 5, responseTimeMs: 840, lastHeartbeat: "22s ago" },
  { id: "agent-compliance", name: "Compliance Reviewer", status: "warning", cpu: 78, memory: 82, queueLength: 18, activeTasks: 6, responseTimeMs: 1320, lastHeartbeat: "31s ago" },
  { id: "agent-risk", name: "Risk Analyst", status: "running", cpu: 54, memory: 62, queueLength: 7, activeTasks: 4, responseTimeMs: 690, lastHeartbeat: "18s ago" },
  { id: "agent-routing", name: "Routing Optimizer", status: "healthy", cpu: 36, memory: 44, queueLength: 2, activeTasks: 1, responseTimeMs: 410, lastHeartbeat: "11s ago" },
  { id: "agent-triage", name: "Incident Triage", status: "critical", cpu: 91, memory: 88, queueLength: 29, activeTasks: 8, responseTimeMs: 2410, lastHeartbeat: "2m ago" }
];

export const eventStreamRows: OpsEvent[] = [
  { id: "evt-101", timestamp: "15:06:41", workflow: "Credit Risk Review", source: "workflow-runtime-engine", severity: "info", eventType: "execution.step.updated", status: "running" },
  { id: "evt-102", timestamp: "15:05:58", workflow: "Incident Response Automation", source: "agent-registry-service", severity: "info", eventType: "agent.reasoning.started", status: "running" },
  { id: "evt-103", timestamp: "15:05:12", workflow: "Supplier Exception Triage", source: "connector.erp", severity: "error", eventType: "dependency.request.failed", status: "failed" },
  { id: "evt-104", timestamp: "15:04:49", workflow: "Enterprise Renewal Copilot", source: "analytics-service", severity: "debug", eventType: "cost.optimization.recorded", status: "succeeded" },
  { id: "evt-105", timestamp: "15:04:21", workflow: "Credit Risk Review", source: "universal-event-bus-service", severity: "warn", eventType: "retry.window.opened", status: "warning" }
];

export const observabilityMetrics: OpsMetric[] = [
  { label: "Request Rate", value: "12.8k/min", trend: "up", delta: "+4.1%", status: "healthy", sparkline: [8, 9, 9.5, 10, 11.2, 12, 12.8], updatedAt: lastOpsUpdate },
  { label: "Error Rate", value: "0.42%", trend: "down", delta: "-0.18%", status: "healthy", sparkline: [0.9, 0.74, 0.62, 0.51, 0.48, 0.44, 0.42], updatedAt: lastOpsUpdate },
  { label: "P95 Latency", value: "1.84s", trend: "down", delta: "-210ms", status: "healthy", sparkline: [2.5, 2.3, 2.0, 1.95, 1.9, 1.88, 1.84], updatedAt: lastOpsUpdate },
  { label: "P99 Latency", value: "3.42s", trend: "flat", delta: "+20ms", status: "warning", sparkline: [3.2, 3.6, 3.4, 3.5, 3.3, 3.4, 3.42], updatedAt: lastOpsUpdate },
  { label: "CPU", value: "67%", trend: "up", delta: "+5%", status: "warning", sparkline: [42, 48, 51, 58, 61, 64, 67], updatedAt: lastOpsUpdate },
  { label: "Memory", value: "74%", trend: "up", delta: "+3%", status: "warning", sparkline: [61, 62, 65, 68, 71, 72, 74], updatedAt: lastOpsUpdate },
  { label: "API Health", value: "99.99%", trend: "flat", delta: "SLO met", status: "healthy", sparkline: [99.9, 99.95, 99.96, 99.99, 99.99, 99.98, 99.99], updatedAt: lastOpsUpdate },
  { label: "WebSocket Health", value: "99.95%", trend: "up", delta: "+0.03%", status: "healthy", sparkline: [99.5, 99.6, 99.7, 99.84, 99.9, 99.93, 99.95], updatedAt: lastOpsUpdate },
  { label: "Dependency Status", value: "1 degraded", trend: "down", delta: "-2", status: "warning", sparkline: [4, 3, 3, 2, 2, 1, 1], updatedAt: lastOpsUpdate }
];

export const deploymentRows: DeploymentRow[] = [
  { id: "prod", environment: "Production", version: "v3.8.14", status: "healthy", rollback: "Available", build: "build-9182", lastDeployment: "42m ago", health: "99.99% API availability" },
  { id: "staging", environment: "Staging", version: "v3.9.0-rc.2", status: "running", rollback: "Available", build: "build-9210", lastDeployment: "11m ago", health: "Smoke tests in progress" },
  { id: "preview", environment: "Preview", version: "phase3-ops-ui", status: "warning", rollback: "Unavailable", build: "build-9216", lastDeployment: "4m ago", health: "1 dependency warning" }
];

export const aiRecommendations: AiRecommendation[] = [
  {
    id: "rec-cost",
    title: "Batch low-risk classifier calls",
    priority: "high",
    confidence: 91,
    businessImpact: "Reduces workflow execution cost without changing approval policy.",
    reasoning: "Classifier traffic spikes in the same tenant window and can be grouped while preserving trace lineage.",
    estimatedSavings: "$18.4k/month",
    suggestedAction: "Approve batching rule for low-risk document classification."
  },
  {
    id: "rec-queue",
    title: "Rebalance compliance review queue",
    priority: "critical",
    confidence: 87,
    businessImpact: "Improves SLA compliance for regulated workflows.",
    reasoning: "Compliance Reviewer has elevated queue length and response time while Routing Optimizer is under-utilized.",
    estimatedSavings: "14h operator time/week",
    suggestedAction: "Assign overflow policy to Platform Reliability."
  },
  {
    id: "rec-retry",
    title: "Tighten ERP retry circuit breaker",
    priority: "medium",
    confidence: 82,
    businessImpact: "Reduces noisy failures during dependency incidents.",
    reasoning: "ERP failures exhaust retry budget and keep downstream notifications blocked.",
    estimatedSavings: "$6.2k/month",
    suggestedAction: "Open trace and tune retry threshold for ERP enrichment."
  }
];

export const executiveSignals = [
  { label: "Platform Readiness Score", value: "94", detail: "Enterprise launch posture", status: "healthy" as OpsStatus },
  { label: "AI Utilization", value: "78%", detail: "Agent capacity in use", status: "running" as OpsStatus },
  { label: "Reliability Trend", value: "+2.1%", detail: "30-day SLO movement", status: "healthy" as OpsStatus },
  { label: "Cost Trend", value: "-7.4%", detail: "Optimized spend trajectory", status: "healthy" as OpsStatus },
  { label: "SLA Compliance", value: "99.3%", detail: "Customer-facing automations", status: "healthy" as OpsStatus },
  { label: "Deployment Risk", value: "Medium", detail: "One preview dependency warning", status: "warning" as OpsStatus },
  { label: "Incident Summary", value: "1 active", detail: "ERP connector degradation", status: "warning" as OpsStatus },
  { label: "Optimization Opportunities", value: "3", detail: "Ready for approval", status: "running" as OpsStatus }
];

export function statusClass(status: OpsStatus) {
  if (["healthy", "succeeded"].includes(status)) return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
  if (["warning", "running", "idle"].includes(status)) return "border-amber-400/25 bg-amber-400/10 text-amber-200";
  return "border-rose-400/30 bg-rose-400/10 text-rose-200";
}

export function priorityClass(priority: OpsPriority) {
  if (priority === "critical") return "border-red-400/35 bg-red-500/15 text-red-100";
  if (priority === "high") return "border-rose-400/30 bg-rose-400/10 text-rose-200";
  if (priority === "medium") return "border-amber-400/25 bg-amber-400/10 text-amber-200";
  return "border-emerald-400/25 bg-emerald-400/10 text-emerald-200";
}
