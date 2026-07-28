import { z } from "zod";

export const serviceConfigSchema = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.coerce.number().int().positive(),
  LOG_LEVEL: z.string().default("info")
});

export type ServiceConfig = z.infer<typeof serviceConfigSchema>;

export function loadConfig<T extends z.ZodRawShape>(schema: z.ZodObject<T>) {
  return schema.parse(process.env);
}

const insecureSecretValues = new Set([
  "",
  "local-development-key",
  "local-internal-secret-change-me",
  "local-development-jwt-secret-change-me-32chars",
  "please-change-me",
  "neo4j_password",
  "copilot"
]);

export function assertProductionSecret(name: string, value: string | undefined, nodeEnv = process.env.NODE_ENV ?? "development") {
  if (nodeEnv !== "production") return;
  if (!value || insecureSecretValues.has(value)) {
    throw new Error(`Missing or insecure production secret: ${name}`);
  }
}

export function assertProductionSecrets(secrets: Record<string, string | undefined>, nodeEnv = process.env.NODE_ENV ?? "development") {
  for (const [name, value] of Object.entries(secrets)) {
    assertProductionSecret(name, value, nodeEnv);
  }
}
