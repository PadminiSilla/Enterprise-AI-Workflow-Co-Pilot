import type { WorkflowDefinition } from "@enterprise-copilot/agents";

export function workflowToMermaid(workflow: WorkflowDefinition) {
  const lines: string[] = [];
  lines.push("flowchart TD");
  // Create agent swimlanes as subgraphs
  const agents = Array.from(new Set(workflow.steps.map((s) => s.agent)));
  agents.forEach((agent) => {
    lines.push(`  subgraph ${agent}[${agent}]`);
    workflow.steps.filter((s) => s.agent === agent).forEach((step) => {
      lines.push(`    ${step.id}["${step.id}: ${escape(step.instruction)}"]`);
    });
    lines.push("  end");
  });

  // Connect dependencies
  workflow.steps.forEach((step) => {
    if (step.dependsOn && step.dependsOn.length) {
      step.dependsOn.forEach((dep) => {
        lines.push(`  ${dep} --> ${step.id}`);
      });
    }
  });

  // Default sequential links for steps without explicit depends
  for (let i = 0; i < workflow.steps.length - 1; i++) {
    const a = workflow.steps[i];
    const b = workflow.steps[i + 1];
    if (!b.dependsOn || b.dependsOn.length === 0) lines.push(`  ${a.id} --> ${b.id}`);
  }

  return lines.join("\n");
}

function escape(s: string) {
  return s.replace(/"/g, "'").slice(0, 120);
}
