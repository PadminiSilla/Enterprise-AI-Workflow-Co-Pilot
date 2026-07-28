import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(8080),
  HOST: z.string().default('0.0.0.0'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  JWT_SECRET: z.string().min(32),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  RATE_LIMIT_MAX: z.coerce.number().default(300),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  AUTH_SERVICE_URL: z.string().default('http://auth-service:3001'),
  WORKFLOW_SERVICE_URL: z.string().default('http://workflow-service:3002'),
  AGENT_SERVICE_URL: z.string().default('http://agent-service:3003'),
  OTEL_ENABLED: z.string().transform(v => v === 'true').default('false'),
  OTEL_COLLECTOR_URL: z.string().default('http://localhost:4318'),
  ENABLE_SWAGGER: z.string().transform(v => v === 'true').default('true'),
});

export type Config = z.infer<typeof envSchema>;

export function loadConfig(): Config {
  const parsed = envSchema.safeParse(process.env);
  
  if (!parsed.success) {
    console.error('❌ Invalid environment variables:', parsed.error.flatten());
    process.exit(1);
  }
  
  return parsed.data;
}

export const config = loadConfig();
