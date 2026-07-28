import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8098),
  LOG_LEVEL: z.string().default("info"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(180),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  CORS_ORIGINS: z.string().default("*"),
  WORKFLOW_RUNTIME_URL: z.string().url().default("http://localhost:8090"),
  EVENT_BUS_URL: z.string().url().default("http://localhost:8091"),
  AGENT_REGISTRY_URL: z.string().url().default("http://localhost:8092"),
  AUTHORIZATION_URL: z.string().url().default("http://localhost:8093"),
  MEMORY_GRAPH_URL: z.string().url().default("http://localhost:8095"),
  PLANNING_OPTIMIZATION_URL: z.string().url().default("http://localhost:8096"),
  COLLABORATION_URL: z.string().url().default("http://localhost:8097"),
  MARKETPLACE_URL: z.string().url().default("http://localhost:8098"),
  AI_STREAM_URL: z.string().optional().default("")
});

export const config = envSchema.parse(process.env);
