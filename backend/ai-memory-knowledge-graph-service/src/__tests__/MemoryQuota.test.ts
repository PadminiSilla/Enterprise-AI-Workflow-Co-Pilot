import { describe, expect, it } from "vitest";
import { MemoryManager } from "../memory/MemoryManager";

class StubMemoryRepository {
  async countForTenant(_tenantId: string) {
    return 1000;
  }

  async store(input: any) {
    return { ...input, id: "mem-1", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }

  async audit() {}
}

class StubEmbeddingPipeline {
  async embed() {
    return [0.1, 0.2, 0.3];
  }
}

class StubVectorRepository {
  async upsert() {}
}

class StubKnowledgeGraphManager {
  async upsertMemory() {}
}

class StubSemanticRetriever {
  async search() {
    return [];
  }
}

class StubRelationshipResolver {
  async inferAndConnect() {}
}

class StubMemorySummarizer {
  summarize() {
    return { summary: "", keywords: [] };
  }
}

class StubContextAssembler {
  assemble() {
    return { context: [] };
  }
}

class StubOptimizationEngine {
  async recommend() {
    return [];
  }
}

describe("Memory quota enforcement", () => {
  it("rejects memory store operations when tenant storage quota is reached", async () => {
    const manager = new MemoryManager(
      new StubMemoryRepository() as any,
      new StubEmbeddingPipeline() as any,
      new StubVectorRepository() as any,
      new StubSemanticRetriever() as any,
      new StubKnowledgeGraphManager() as any,
      new StubRelationshipResolver() as any,
      new StubMemorySummarizer() as any,
      new StubContextAssembler() as any,
      new StubOptimizationEngine() as any
    );

    await expect(
      manager.store({
        tenantId: "tenant-quota-memory",
        memoryType: "note",
        title: "Quota Test",
        content: "testing quota",
        importance: 0.5,
        confidence: 0.75,
        tags: [],
        metadata: {},
        source: "test"
      })
    ).rejects.toThrow("Memory storage quota exceeded");
  });
});
