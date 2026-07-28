import OpenAI from "openai";
import { fallbackSummary } from "./emailLogic";

export interface AiClient {
  summarizeEmail(input: { subject?: string; body: string }): Promise<string>;
}

export class OpenAiEmailClient implements AiClient {
  private client: OpenAI | null;
  private model: string;

  constructor(apiKey?: string, model = "gpt-4o-mini") {
    this.client = apiKey ? new OpenAI({ apiKey }) : null;
    this.model = model;
  }

  async summarizeEmail(input: { subject?: string; body: string }) {
    if (!this.client) {
      return fallbackSummary(`${input.subject || ""} ${input.body}`);
    }

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages: [
        { role: "system", content: "Summarize enterprise email into one concise operational summary." },
        { role: "user", content: `Subject: ${input.subject || ""}\n\n${input.body}` }
      ],
      temperature: 0.2
    });

    return response.choices[0]?.message?.content || fallbackSummary(input.body);
  }
}
