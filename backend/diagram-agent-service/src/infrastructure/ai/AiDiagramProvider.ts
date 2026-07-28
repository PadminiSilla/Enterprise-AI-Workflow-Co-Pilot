import { AppError, createLogger, structuredDiagramSchema, type StructuredDiagram } from "@enterprise-copilot/shared";
import type { DiagramServiceConfig } from "../../config/env";
import { buildDiagramSystemPrompt, buildDiagramUserPrompt, createDeterministicStructuredDiagram } from "../../prompts/diagramPrompt";

export interface AiDiagramProvider {
  generateStructuredDiagram(input: { prompt: string; title: string; diagramType: string }): Promise<StructuredDiagram>;
}

const logger = createLogger("diagram-agent-ai");

export class DeterministicDiagramProvider implements AiDiagramProvider {
  async generateStructuredDiagram(input: { prompt: string; title: string; diagramType: string }) {
    return createDeterministicStructuredDiagram(input);
  }
}

export class OpenAiDiagramProvider implements AiDiagramProvider {
  constructor(private readonly config: DiagramServiceConfig) {}

  async generateStructuredDiagram(input: { prompt: string; title: string; diagramType: string }) {
    if (!this.config.OPENAI_API_KEY) {
      throw new AppError(503, "ai_provider_unavailable", "OPENAI_API_KEY is not configured");
    }

    const payload = await withRetry(
      () => this.requestOpenAi(input),
      this.config.AI_MAX_RETRIES,
      "openai"
    );

    return structuredDiagramSchema.parse(extractJson(payload));
  }

  private async requestOpenAi(input: { prompt: string; title: string; diagramType: string }) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.AI_REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.config.OPENAI_API_KEY}`,
          "content-type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.config.OPENAI_MODEL,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: buildDiagramSystemPrompt() },
            { role: "user", content: buildDiagramUserPrompt(input) }
          ]
        })
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`OpenAI diagram request failed: ${response.status} ${text.slice(0, 300)}`);
      }

      const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const content = body.choices?.[0]?.message?.content;
      if (!content) throw new Error("OpenAI returned an empty diagram response");
      return content;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export class AnthropicDiagramProvider implements AiDiagramProvider {
  constructor(private readonly config: DiagramServiceConfig) {}

  async generateStructuredDiagram(input: { prompt: string; title: string; diagramType: string }) {
    if (!this.config.ANTHROPIC_API_KEY) {
      throw new AppError(503, "ai_provider_unavailable", "ANTHROPIC_API_KEY is not configured");
    }

    const payload = await withRetry(
      () => this.requestAnthropic(input),
      this.config.AI_MAX_RETRIES,
      "anthropic"
    );

    return structuredDiagramSchema.parse(extractJson(payload));
  }

  private async requestAnthropic(input: { prompt: string; title: string; diagramType: string }) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.AI_REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": this.config.ANTHROPIC_API_KEY ?? "",
          "anthropic-version": "2023-06-01",
          "content-type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.config.ANTHROPIC_MODEL,
          max_tokens: 3000,
          temperature: 0.1,
          system: buildDiagramSystemPrompt(),
          messages: [{ role: "user", content: buildDiagramUserPrompt(input) }]
        })
      });

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        throw new Error(`Anthropic diagram request failed: ${response.status} ${text.slice(0, 300)}`);
      }

      const body = (await response.json()) as { content?: Array<{ type: string; text?: string }> };
      const text = body.content?.find((part) => part.type === "text")?.text;
      if (!text) throw new Error("Anthropic returned an empty diagram response");
      return text;
    } finally {
      clearTimeout(timeout);
    }
  }
}

export function createAiDiagramProvider(config: DiagramServiceConfig): AiDiagramProvider {
  if (config.DIAGRAM_AI_PROVIDER === "anthropic") return new AnthropicDiagramProvider(config);
  if (config.DIAGRAM_AI_PROVIDER === "none") return new DeterministicDiagramProvider();
  if (!config.OPENAI_API_KEY) {
    logger.warn("OPENAI_API_KEY missing; using deterministic diagram fallback");
    return new DeterministicDiagramProvider();
  }
  return new OpenAiDiagramProvider(config);
}

async function withRetry<T>(operation: () => Promise<T>, maxRetries: number, provider: string): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= Math.max(1, maxRetries); attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        const delayMs = Math.min(2 ** attempt * 250, 3000);
        logger.warn({ provider, attempt, delayMs, err: error }, "AI diagram generation failed; retrying");
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError;
}

function extractJson(content: string) {
  const trimmed = content.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) throw new AppError(502, "invalid_ai_diagram_json", "AI provider did not return JSON");
    return JSON.parse(match[0]);
  }
}
