import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EmbeddingPipeline } from "../embeddings/EmbeddingPipeline";
import { SimilarityEngine } from "../retrieval/SimilarityEngine";

describe("SimilarityEngine", () => {
  it("scores related text higher than unrelated text", async () => {
    const embeddings = new EmbeddingPipeline();
    const similarity = new SimilarityEngine();
    const query = await embeddings.embed("workflow timeout retry failure");
    const related = await embeddings.embed("execution failed because workflow timeout retry exhausted");
    const unrelated = await embeddings.embed("quarterly sales forecast and hiring plan");

    assert.ok(similarity.cosine(query, related) > similarity.cosine(query, unrelated));
  });
});
