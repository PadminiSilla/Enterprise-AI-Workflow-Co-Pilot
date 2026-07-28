import { KnowledgeGraphManager } from "./KnowledgeGraphManager";
import type { MemoryRecord } from "../types";

export class RelationshipResolver {
  constructor(private readonly graph = new KnowledgeGraphManager()) {}

  async inferAndConnect(memory: MemoryRecord, candidates: MemoryRecord[]) {
    const relationships = [];
    for (const candidate of candidates) {
      if (candidate.id === memory.id) continue;
      const sharedTags = memory.tags.filter((tag) => candidate.tags.includes(tag));
      if (sharedTags.length > 0) {
        relationships.push(
          await this.graph.connect({
            tenantId: memory.tenantId,
            sourceMemoryId: memory.id,
            targetMemoryId: candidate.id,
            relationshipType: "shares_context",
            weight: Math.min(1, sharedTags.length / Math.max(memory.tags.length, 1)),
            evidence: { sharedTags }
          })
        );
      }
      if (memory.workflowId && memory.workflowId === candidate.workflowId) {
        relationships.push(
          await this.graph.connect({
            tenantId: memory.tenantId,
            sourceMemoryId: memory.id,
            targetMemoryId: candidate.id,
            relationshipType: "same_workflow",
            weight: 0.8,
            evidence: { workflowId: memory.workflowId }
          })
        );
      }
    }
    return relationships;
  }
}
