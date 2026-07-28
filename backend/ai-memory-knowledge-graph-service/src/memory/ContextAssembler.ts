import type { MemorySearchResult } from "../types";

export class ContextAssembler {
  assemble(results: MemorySearchResult[]) {
    return {
      memories: results.map((result) => ({
        id: result.memory.id,
        type: result.memory.memoryType,
        title: result.memory.title,
        summary: result.memory.summary,
        content: result.memory.content,
        score: result.score,
        tags: result.memory.tags
      })),
      contextText: results
        .map((result, index) => `[${index + 1}] ${result.memory.title}\n${result.memory.summary ?? result.memory.content}`)
        .join("\n\n")
    };
  }
}
