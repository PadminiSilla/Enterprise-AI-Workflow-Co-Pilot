import type { WorkspaceMemory } from "./types";

export class InMemoryContextStore {
  private memory = new Map<string, WorkspaceMemory>();

  get(workflowRunId: string): WorkspaceMemory {
    const existing = this.memory.get(workflowRunId);
    if (existing) return existing;
    const created = { facts: [], decisions: [], artifacts: {} };
    this.memory.set(workflowRunId, created);
    return created;
  }

  appendFact(workflowRunId: string, fact: string) {
    const memory = this.get(workflowRunId);
    if (fact && !memory.facts.includes(fact)) memory.facts.push(fact);
    return memory;
  }

  appendDecision(workflowRunId: string, decision: string) {
    const memory = this.get(workflowRunId);
    if (decision && !memory.decisions.includes(decision)) memory.decisions.push(decision);
    return memory;
  }

  mergeArtifacts(workflowRunId: string, artifacts: Record<string, unknown>) {
    const memory = this.get(workflowRunId);
    memory.artifacts = { ...memory.artifacts, ...artifacts };
    return memory;
  }
}
