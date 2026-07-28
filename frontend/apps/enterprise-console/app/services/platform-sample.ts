import type { PlatformSnapshot } from "../types/platform";

export const platformSample: PlatformSnapshot = {
  tenant: {
    id: "tenant-acme",
    name: "Acme Enterprise",
    plan: "regulated",
    region: "us-east-1",
    rbacProfile: "Platform Administrator"
  },
  workflows: {
    activeRuns: 42,
    successRate: 0.982,
    costToday: 1842.38,
    p95LatencyMs: 8420,
    nodes: [
      { id: "trigger", label: "Customer Event", kind: "trigger", owner: "event-bus", status: "running", latencyMs: 120, cost: 0, risk: "low", capabilities: ["webhook"] },
      { id: "classify", label: "Intent Classifier", kind: "agent", owner: "agent-registry", status: "running", latencyMs: 920, cost: 0.08, risk: "low", capabilities: ["nlp", "routing"] },
      { id: "memory", label: "Retrieve Policy Memory", kind: "memory", owner: "knowledge-graph", status: "running", latencyMs: 480, cost: 0.02, risk: "medium", capabilities: ["semantic-search"] },
      { id: "approval", label: "High-Risk Approval", kind: "approval", owner: "governance", status: "waiting", latencyMs: 3000, cost: 0, risk: "high", capabilities: ["rbac", "audit"] },
      { id: "execute", label: "Execute Resolution", kind: "tool", owner: "runtime", status: "queued", latencyMs: 1500, cost: 0.12, risk: "medium", capabilities: ["action"] },
      { id: "publish", label: "Publish Event", kind: "event", owner: "event-bus", status: "queued", latencyMs: 160, cost: 0.01, risk: "low", capabilities: ["stream"] }
    ],
    edges: [
      { id: "e1", source: "trigger", target: "classify" },
      { id: "e2", source: "classify", target: "memory" },
      { id: "e3", source: "memory", target: "approval" },
      { id: "e4", source: "approval", target: "execute" },
      { id: "e5", source: "execute", target: "publish" }
    ]
  },
  agents: [
    { id: "agent-router", name: "Routing Strategist", type: "planner", status: "online", successRate: 0.991, p95LatencyMs: 980, queueDepth: 7, costPerRun: 0.06, capabilities: ["planning", "routing"] },
    { id: "agent-repair", name: "Workflow Repair", type: "optimizer", status: "online", successRate: 0.974, p95LatencyMs: 1280, queueDepth: 3, costPerRun: 0.09, capabilities: ["repair", "simulation"] },
    { id: "agent-compliance", name: "Compliance Reviewer", type: "governance", status: "degraded", successRate: 0.943, p95LatencyMs: 2400, queueDepth: 19, costPerRun: 0.11, capabilities: ["policy", "approval"] }
  ],
  memories: [
    { id: "mem-1", title: "SOC2 data handling policy", source: "knowledge-graph", semanticScore: 0.94, updatedAt: "2026-05-27T18:30:00Z", entities: ["SOC2", "PII", "retention"], summary: "Use regional processors and approval gates for sensitive customer records." },
    { id: "mem-2", title: "Q2 escalation playbook", source: "workspace", semanticScore: 0.89, updatedAt: "2026-05-26T11:20:00Z", entities: ["support", "priority", "sla"], summary: "Priority-one escalations require manager approval before external actions." },
    { id: "mem-3", title: "Agent cost benchmarks", source: "observability", semanticScore: 0.86, updatedAt: "2026-05-25T07:45:00Z", entities: ["cost", "latency", "agents"], summary: "Classifier models are cheapest when batched across branch fan-out." }
  ],
  marketplace: [
    { id: "tpl-incident", name: "Incident Response Automation", category: "IT Ops", description: "Triage, enrich, approve, and resolve production incidents.", installs: 1284, rating: 4.8, governance: "medium", estimatedSavings: "18h/week" },
    { id: "tpl-vendor", name: "Vendor Risk Review", category: "GRC", description: "Collect evidence, score risk, and route approvals.", installs: 744, rating: 4.7, governance: "high", estimatedSavings: "$42k/qtr" },
    { id: "tpl-research", name: "Market Research Briefing", category: "Strategy", description: "Research, synthesize, cite, and publish executive briefs.", installs: 2031, rating: 4.9, governance: "low", estimatedSavings: "9h/report" }
  ],
  recommendations: [
    { id: "rec-1", workflowId: "customer-resolution", type: "parallelization", severity: "medium", title: "Parallelize policy retrieval and classification", description: "Independent graph lookup can start immediately after trigger normalization.", expectedImpact: { latencyDeltaMs: -1400 } },
    { id: "rec-2", workflowId: "customer-resolution", type: "agent-selection", severity: "high", title: "Shift compliance review to backup agent", description: "Primary reviewer is degraded with elevated queue depth.", expectedImpact: { latencyDeltaMs: -900, reliabilityDelta: 0.018 } }
  ],
  approvals: [
    { id: "ap-1", title: "Execute customer credit adjustment", requester: "Resolution Workflow", workflowId: "customer-resolution", policy: "Financial action threshold", risk: "high", dueAt: "2026-05-28T16:00:00Z", status: "pending" },
    { id: "ap-2", title: "Export evidence packet", requester: "Vendor Risk Review", workflowId: "vendor-risk", policy: "Sensitive document egress", risk: "medium", dueAt: "2026-05-29T10:00:00Z", status: "pending" }
  ],
  governance: [
    { id: "gov-1", title: "Privileged workflow execution", domain: "access", severity: "high", owner: "Security", openFindings: 3, trend: -1 },
    { id: "gov-2", title: "PII memory retrieval policy", domain: "data", severity: "medium", owner: "Data Governance", openFindings: 7, trend: 2 },
    { id: "gov-3", title: "Model routing exceptions", domain: "model", severity: "low", owner: "AI Platform", openFindings: 2, trend: 0 }
  ],
  traces: [
    { id: "trace-1", step: "classify", observation: "Customer intent matched refund policy with 0.91 confidence.", decision: "Route to financial approval branch.", confidence: 0.91, timestamp: "10:24:12" },
    { id: "trace-2", step: "memory", observation: "Found SOC2 and financial threshold controls.", decision: "Require approval before executing adjustment.", confidence: 0.88, timestamp: "10:24:13" },
    { id: "trace-3", step: "approval", observation: "Requester has write permission but amount exceeds auto-approve threshold.", decision: "Pause workflow and notify approver group.", confidence: 0.96, timestamp: "10:24:14" }
  ]
};
