export type WorkflowNodeKind = "trigger" | "agent" | "approval" | "action" | "analytics";

export type WorkflowNode = {
  id: string;
  kind: WorkflowNodeKind;
  label: string;
};

export const starterWorkflow: WorkflowNode[] = [
  { id: "goal", kind: "trigger", label: "Business goal" },
  { id: "route", kind: "agent", label: "Intent router" },
  { id: "approve", kind: "approval", label: "Human approval" },
  { id: "execute", kind: "action", label: "Execute workflow" },
  { id: "measure", kind: "analytics", label: "Measure outcome" }
];
