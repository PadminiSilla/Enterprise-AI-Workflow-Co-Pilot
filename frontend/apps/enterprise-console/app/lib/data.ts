export const sampleDashboard = {
  metrics: [
    { label: "Active workflows", value: "24" },
    { label: "Open projects", value: "12" },
    { label: "New meetings", value: "7" },
    { label: "Email tasks", value: "18" }
  ],
  chart: [
    { name: "Mon", workflows: 14, agents: 10 },
    { name: "Tue", workflows: 22, agents: 18 },
    { name: "Wed", workflows: 19, agents: 16 },
    { name: "Thu", workflows: 27, agents: 19 },
    { name: "Fri", workflows: 24, agents: 22 }
  ],
  highlights: [
    { label: "AI agents online", value: "92%" },
    { label: "Sentiment accuracy", value: "97%" },
    { label: "Task throughput", value: "5.6x" }
  ]
};

export const sampleProjects = [
  { id: "P-001", name: "Tenant onboarding automation", owner: "Customer Ops", status: "Active", progress: 82 },
  { id: "P-002", name: "Contract review pipeline", owner: "Legal", status: "Review", progress: 46 },
  { id: "P-003", name: "Sales brief generation", owner: "Revenue", status: "Live", progress: 68 },
  { id: "P-004", name: "Knowledge base sync", owner: "Engineering", status: "Scheduled", progress: 24 }
];

export const sampleMeetings = [
  { id: "M-11", title: "Quarterly review prep", owner: "Operations", date: "May 20", status: "On track" },
  { id: "M-12", title: "AI governance briefing", owner: "Compliance", date: "May 21", status: "Pending" },
  { id: "M-13", title: "Partner integration sync", owner: "Product", date: "May 23", status: "Confirmed" }
];

export const sampleEmailIntelligence = [
  { id: "E-71", subject: "Customer follow-up draft", sender: "ops@tenant.com", status: "Ready" },
  { id: "E-72", subject: "Legal milestone summary", sender: "legal@tenant.com", status: "Review" },
  { id: "E-73", subject: "Executive update brief", sender: "ceo@tenant.com", status: "Sent" }
];

export const sampleAnalytics = {
  performance: [
    { name: "Revenue", value: 78 },
    { name: "Retention", value: 65 },
    { name: "Engagement", value: 88 }
  ],
  funnel: [
    { step: "Discovery", count: 240 },
    { step: "Evaluation", count: 132 },
    { step: "Activation", count: 98 },
    { step: "Expansion", count: 62 }
  ]
};

export const sampleIntegrations = [
  { name: "Azure OpenAI", status: "Connected", detail: "Embedding + completion" },
  { name: "Workday", status: "Synced", detail: "People and org data" },
  { name: "Gmail", status: "Live", detail: "Intelligent triage" }
];

export const sampleAgents = [
  { id: "A-01", name: "Workflow Orchestrator", status: "Running", latency: "92ms" },
  { id: "A-02", name: "Email Summarizer", status: "Idle", latency: "0ms" },
  { id: "A-03", name: "Meeting Analyst", status: "Active", latency: "110ms" }
];

export const sampleSettings = {
  tenantName: "North Star Labs",
  region: "East US",
  notifications: true,
  autoSync: true
};
