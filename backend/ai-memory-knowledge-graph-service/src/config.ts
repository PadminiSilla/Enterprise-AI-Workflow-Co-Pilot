import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8130),
  LOG_LEVEL: z.string().default("info"),
  DATABASE_URL: z.string().default("postgresql://copilot:copilot@localhost:5432/copilot"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  NEO4J_URI: z.string().default("bolt://localhost:7687"),
  NEO4J_USERNAME: z.string().default("neo4j"),
  NEO4J_PASSWORD: z.string().optional(),
  NEO4J_DATABASE: z.string().default("neo4j"),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(384),
  EMBEDDING_PROVIDER: z.enum(["local-hash", "external"]).default("local-hash"),
  VECTOR_INDEX_PROVIDER: z.enum(["postgres", "external"]).default("postgres"),
  MEMORY_CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(300),
  CORS_ORIGINS: z.string().default("*"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  MEMORY_STORAGE_QUOTA: z.coerce.number().int().positive().default(1000)
});

export const config = envSchema.parse(process.env);

assertProductionSecrets({
  DATABASE_URL: config.DATABASE_URL,
  REDIS_URL: config.REDIS_URL,
  NEO4J_PASSWORD: config.NEO4J_PASSWORD
});

function assertProductionSecrets(secrets: Record<string, string | undefined>) {
  if (config.NODE_ENV !== "production") return;
  const insecure = new Set(["", "please-change-me", "neo4j_password", "copilot"]);
  for (const [name, value] of Object.entries(secrets)) {
    if (!value || insecure.has(value)) throw new Error(`Missing or insecure production secret: ${name}`);
  }
}
