import { trace } from "@opentelemetry/api";
import { EmbeddingPipeline } from "../embeddings/EmbeddingPipeline";
import { KnowledgeGraphManager } from "../graph/KnowledgeGraphManager";
import { RelationshipResolver } from "../graph/RelationshipResolver";
import { OptimizationEngine } from "../optimization/OptimizationEngine";
import { MemoryRepository } from "../repositories/MemoryRepository";
import { VectorRepository } from "../repositories/VectorRepository";
import { SemanticRetriever } from "../retrieval/SemanticRetriever";
import { MemorySummarizer } from "../summarization/MemorySummarizer";
import { ContextAssembler } from "./ContextAssembler";
import { metrics } from "../plugins/metrics";
import { config } from "../config";
import type { MemorySearchRequest } from "../types";

export class MemoryManager {
  private tracer = trace.getTracer("ai-memory-knowledge-graph-service");

  constructor(
    private readonly repository = new MemoryRepository(),
    private readonly embeddings = new EmbeddingPipeline(),
    private readonly vectors = new VectorRepository(),
    private readonly retriever = new SemanticRetriever(),
    private readonly graph = new KnowledgeGraphManager(),
    private readonly relationships = new RelationshipResolver(),
    private readonly summarizer = new MemorySummarizer(),
    private readonly context = new ContextAssembler(),
    private readonly optimizer = new OptimizationEngine()
  ) {}

  async store(input: Parameters<MemoryRepository["store"]>[0]) {
    return this.tracer.startActiveSpan("MemoryManager.store", async (span) => {
      try {
        const tenantMemoryCount = await this.repository.countForTenant(input.tenantId);
        if (tenantMemoryCount >= config.MEMORY_STORAGE_QUOTA) {
          throw new Error(`Memory storage quota exceeded for tenant ${input.tenantId}. Limit: ${config.MEMORY_STORAGE_QUOTA}`);
        }

        const memory = await this.repository.store(input);
        const embedding = await this.embeddings.embed(`${memory.title}\n${memory.summary ?? ""}\n${memory.content}`);
        await this.vectors.upsert({ memoryId: memory.id, tenantId: memory.tenantId, embedding, model: this.embeddings.model });
        await this.graph.upsertMemory(memory);

        const related = await this.retriever.search({
          tenantId: memory.tenantId,
          query: memory.content,
          memoryTypes: [memory.memoryType],
          workflowId: memory.workflowId ?? undefined,
          agentId: memory.agentId ?? undefined,
          limit: 8,
          minScore: 0.25
        });
        await this.relationships.inferAndConnect(memory, related.map((result) => result.memory));
        metrics.memoriesStored.inc({ tenantId: memory.tenantId, type: memory.memoryType });
        await this.repository.audit({ tenantId: memory.tenantId, actorId: memory.createdBy ?? undefined, action: "memory.store", memoryId: memory.id });
        return memory;
      } finally {
        span.end();
      }
    });
  }

  async get(tenantId: string, memoryId: string, actorId?: string) {
    const memory = await this.repository.get(tenantId, memoryId);
    await this.repository.audit({ tenantId, actorId, action: "memory.get", memoryId });
    return memory;
  }

  async search(input: MemorySearchRequest, actorId?: string) {
    const results = await this.retriever.search(input);
    await this.repository.audit({ tenantId: input.tenantId, actorId, action: "memory.search", query: input.query, metadata: { count: results.length } });
    return { results, context: this.context.assemble(results) };
  }

  async summarize(input: { tenantId: string; memoryIds?: string[]; query?: string; workflowId?: string; agentId?: string; maxMemories: number }, actorId?: string) {
    const memories = input.query
      ? (await this.retriever.search({ tenantId: input.tenantId, query: input.query, workflowId: input.workflowId, agentId: input.agentId, limit: input.maxMemories, minScore: 0 })).map((result) => result.memory)
      : await this.repository.listForSummary({ ...input, limit: input.maxMemories });
    const summary = this.summarizer.summarize(memories, input.query);
    const recommendations = await this.optimizer.recommend(input.tenantId, memories);
    await this.repository.audit({ tenantId: input.tenantId, actorId, action: "memory.summarize", query: input.query, metadata: { count: memories.length } });
    return { ...summary, recommendations };
  }
}
