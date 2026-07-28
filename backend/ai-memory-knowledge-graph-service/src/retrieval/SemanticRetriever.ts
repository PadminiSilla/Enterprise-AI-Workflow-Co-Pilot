import { EmbeddingPipeline } from "../embeddings/EmbeddingPipeline";
import { VectorRepository } from "../repositories/VectorRepository";
import { SimilarityEngine } from "./SimilarityEngine";
import type { MemorySearchRequest, MemorySearchResult } from "../types";

export class SemanticRetriever {
  constructor(
    private readonly embeddings = new EmbeddingPipeline(),
    private readonly vectors = new VectorRepository(),
    private readonly similarity = new SimilarityEngine()
  ) {}

  async search(input: MemorySearchRequest): Promise<MemorySearchResult[]> {
    const queryEmbedding = await this.embeddings.embed(input.query);
    const candidates = await this.vectors.candidates(input);
    return candidates
      .map((candidate) => {
        const semantic = this.similarity.cosine(queryEmbedding, candidate.embedding);
        const importanceBoost = candidate.memory.importance * 0.08;
        const confidenceBoost = candidate.memory.confidence * 0.04;
        const score = Math.max(0, Math.min(1, semantic + importanceBoost + confidenceBoost));
        return {
          memory: candidate.memory,
          score,
          reasons: ["semantic_similarity", ...(importanceBoost ? ["importance_boost"] : [])]
        };
      })
      .filter((result) => result.score >= input.minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, input.limit);
  }
}
