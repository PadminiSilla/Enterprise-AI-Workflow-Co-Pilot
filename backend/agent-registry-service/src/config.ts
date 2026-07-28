import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8096),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/enterprise_copilot"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  AGENT_REGISTRY_QUEUE: z.string().default("agent-registry-events"),
  HEARTBEAT_TTL_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  CORS_ORIGINS: z.string().default("*"),
  LOG_LEVEL: z.string().default("info")
});

export const config = envSchema.parse(process.env);
