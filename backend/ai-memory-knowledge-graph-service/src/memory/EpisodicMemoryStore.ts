import { MemoryRepository } from "../repositories/MemoryRepository";

export class EpisodicMemoryStore {
  constructor(private readonly repository = new MemoryRepository()) {}

  async recordExecutionEpisode(input: {
    tenantId: string;
    workflowId?: string;
    executionId: string;
    agentId?: string;
    title: string;
    content: string;
    createdBy?: string;
    metadata?: Record<string, unknown>;
  }) {
    return this.repository.store({
      ...input,
      memoryType: "episodic",
      importance: 0.75,
      confidence: 0.85,
      tags: ["execution", "episode", ...(input.agentId ? ["agent"] : [])],
      metadata: input.metadata ?? {},
      source: "workflow-runtime-engine"
    });
  }
}
