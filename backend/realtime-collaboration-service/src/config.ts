import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8120),
  LOG_LEVEL: z.string().default("info"),
  DATABASE_URL: z.string().default("postgresql://copilot:copilot@localhost:5432/copilot"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  CORS_ORIGINS: z.string().default("*"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  ROOM_IDLE_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  SNAPSHOT_INTERVAL_UPDATES: z.coerce.number().int().positive().default(50),
  AUTHORIZATION_SERVICE_URL: z.string().url().default("http://localhost:8110")
});

export const config = envSchema.parse(process.env);
