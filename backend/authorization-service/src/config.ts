import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8110),
  LOG_LEVEL: z.string().default("info"),
  DATABASE_URL: z.string().default("postgresql://copilot:copilot@localhost:5432/copilot"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().default("enterprise-ai-workflow-copilot"),
  JWT_AUDIENCE: z.string().default("enterprise-ai-workflow-copilot-api"),
  CORS_ORIGINS: z.string().default("*"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  PERMISSION_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
  POLICY_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(120)
});

export const config = envSchema.parse(process.env);
