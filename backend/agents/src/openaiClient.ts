import OpenAI from "openai";

export interface AgentModelClient {
  complete(prompt: string): Promise<string>;
  stream(prompt: string): AsyncIterable<string>;
}

export class OpenAiAgentClient implements AgentModelClient {
  private client: OpenAI | null;
  private model: string;

  constructor(apiKey?: string, model = "gpt-4o-mini") {
    this.client = apiKey ? new OpenAI({ apiKey }) : null;
    this.model = model;
  }

  async complete(prompt: string) {
    if (!this.client) {
      return `Local model fallback:\n${prompt.slice(0, 700)}`;
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2
    });
    return response.choices[0]?.message?.content || "";
  }

  async *stream(prompt: string) {
    if (!this.client) {
      for (const chunk of [`Local model fallback:\n`, prompt.slice(0, 180), "\n[done]"]) {
        yield chunk;
      }
      return;
    }

    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      stream: true
    });

    for await (const part of stream) {
      const content = part.choices[0]?.delta?.content;
      if (content) yield content;
    }
  }
}
