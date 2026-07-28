export const platformDomains = [
  {
    name: "AI orchestration",
    description: "Routes goals to specialist agents, coordinates tool calls, and tracks run state."
  },
  {
    name: "Knowledge and RAG",
    description: "Ingests tenant documents, builds embeddings, and grounds model responses."
  },
  {
    name: "Governance",
    description: "Applies tenant isolation, role checks, human approvals, and audit retention."
  }
];

export const workflowRuns = [
  { id: "run-101", name: "Quarterly account brief", owner: "Sales Ops", status: "Running" },
  { id: "run-102", name: "Meeting follow-up draft", owner: "Customer Success", status: "Approved" },
  { id: "run-103", name: "Contract risk scan", owner: "Legal", status: "Pending" }
];
