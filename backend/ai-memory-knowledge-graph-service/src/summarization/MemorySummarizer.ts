import type { MemoryRecord } from "../types";

export class MemorySummarizer {
  summarize(memories: MemoryRecord[], prompt?: string) {
    const top = memories.slice(0, 12);
    const themes = new Map<string, number>();
    for (const memory of top) for (const tag of memory.tags) themes.set(tag, (themes.get(tag) ?? 0) + 1);
    const themeText = [...themes.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([tag]) => tag)
      .join(", ");
    const bullets = top.map((memory) => `- ${memory.title}: ${memory.summary ?? memory.content.slice(0, 220)}`);
    return {
      prompt,
      memoryCount: memories.length,
      themes: themeText ? themeText.split(", ") : [],
      summary: [`Key themes: ${themeText || "none"}`, ...bullets].join("\n")
    };
  }
}
