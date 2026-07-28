import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8095),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/enterprise_copilot"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  WORKFLOW_EXECUTION_QUEUE: z.string().default("workflow-runtime-execution"),
  AGENT_INVOCATION_QUEUE: z.string().default("agent-invocation"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  CORS_ORIGINS: z.string().default("*"),
  LOG_LEVEL: z.string().default("info")
});

export const config = envSchema.parse(process.env);

assertProductionSecrets({
  DATABASE_URL: config.DATABASE_URL,
  REDIS_URL: config.REDIS_URL
});

function assertProductionSecrets(secrets: Record<string, string | undefined>) {
  if (config.NODE_ENV !== "production") return;
  const insecure = new Set(["", "copilot"]);
  for (const [name, value] of Object.entries(secrets)) {
    if (!value || insecure.has(value)) throw new Error(`Missing or insecure production secret: ${name}`);
  }
}
