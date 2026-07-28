import crypto from "node:crypto";
import { config } from "../config";

export class EmbeddingPipeline {
  readonly model = config.EMBEDDING_PROVIDER === "local-hash" ? "local-hash-v1" : "external";
  readonly dimensions = config.EMBEDDING_DIMENSIONS;

  async embed(text: string) {
    const vector = new Array<number>(this.dimensions).fill(0);
    const tokens = tokenize(text);
    for (const token of tokens) {
      const hash = crypto.createHash("sha256").update(token).digest();
      const index = hash.readUInt32BE(0) % this.dimensions;
      const sign = hash[4] % 2 === 0 ? 1 : -1;
      vector[index] += sign * (1 + Math.log(token.length + 1));
    }
    return normalize(vector);
  }
}

function tokenize(text: string) {
  return text.toLowerCase().match(/[a-z0-9_-]+/g) ?? [];
}

function normalize(vector: number[]) {
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map((value) => Number((value / magnitude).toFixed(8)));
}
