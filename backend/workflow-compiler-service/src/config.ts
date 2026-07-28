import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8094),
  LOG_LEVEL: z.string().default("info"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  CORS_ORIGINS: z.string().default("*"),
  WORKFLOW_QUEUE_NAME: z.string().default("workflow-compilation"),
  COMPILER_VERSION: z.string().default("0.1.0")
});

export const config = envSchema.parse(process.env);
