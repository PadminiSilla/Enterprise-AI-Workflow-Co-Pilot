import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  HOST: z.string().default("0.0.0.0"),
  PORT: z.coerce.number().int().positive().default(8098),
  DATABASE_URL: z.string().default("postgresql://postgres:postgres@localhost:5432/enterprise_copilot"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  NEO4J_URI: z.string().default("bolt://localhost:7687"),
  NEO4J_USERNAME: z.string().default("neo4j"),
  NEO4J_PASSWORD: z.string().default("neo4j_password"),
  PLANNING_QUEUE: z.string().default("autonomous-planning-jobs"),
  WORKFLOW_RUNTIME_URL: z.string().url().default("http://localhost:8095"),
  EVENT_BUS_URL: z.string().url().default("http://localhost:8096"),
  MEMORY_GRAPH_URL: z.string().url().default("http://localhost:8097"),
  AGENT_REGISTRY_URL: z.string().url().default("http://localhost:8094"),
  OBSERVABILITY_URL: z.string().url().default("http://localhost:4318"),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  CORS_ORIGINS: z.string().default("*"),
  LOG_LEVEL: z.string().default("info")
});

export const config = envSchema.parse(process.env);

if (config.NODE_ENV === "production") {
  const insecure = new Set(["", "neo4j_password", "copilot"]);
  for (const [name, value] of Object.entries({ DATABASE_URL: config.DATABASE_URL, REDIS_URL: config.REDIS_URL, NEO4J_PASSWORD: config.NEO4J_PASSWORD })) {
    if (!value || insecure.has(value)) throw new Error(`Missing or insecure production secret: ${name}`);
  }
}
