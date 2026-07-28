import { loadConfig } from "@enterprise-copilot/shared";
import { z } from "zod";

export const diagramServiceConfig = loadConfig(
  z.object({
    PORT: z.coerce.number().default(8112),
    DATABASE_URL: z.string().url(),
    REDIS_URL: z.string().default("redis://redis:6379"),
    INTERNAL_SERVICE_SECRET: z.string().optional(),
    CORS_ORIGINS: z.string().default("http://localhost:3000"),
    OTEL_EXPORTER_OTLP_ENDPOINT: z.string().url().optional(),
    LOG_LEVEL: z.string().default("info"),
    DIAGRAM_AI_PROVIDER: z.enum(["openai", "anthropic", "none"]).default("openai"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_MODEL: z.string().default("gpt-4o-mini"),
    ANTHROPIC_API_KEY: z.string().optional(),
    ANTHROPIC_MODEL: z.string().default("claude-3-5-sonnet-latest"),
    AI_REQUEST_TIMEOUT_MS: z.coerce.number().default(30_000),
    AI_MAX_RETRIES: z.coerce.number().default(3),
    DIAGRAM_RATE_LIMIT_MAX: z.coerce.number().default(120),
    DIAGRAM_RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000)
  })
);

export type DiagramServiceConfig = typeof diagramServiceConfig;
