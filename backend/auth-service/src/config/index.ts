import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(8101),
  HOST: z.string().default('0.0.0.0'),
  PUBLIC_BASE_URL: z.string().url().default('http://localhost:8101'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  
  // Database
  DATABASE_URL: z.string().url(),
  
  // Redis
  REDIS_URL: z.string().default('redis://localhost:6379'),
  
  // JWT
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().default('enterprise-ai-workflow-copilot'),
  JWT_AUDIENCE: z.string().default('enterprise-ai-workflow-copilot-api'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default('30d'),
  
  // Security
  BCRYPT_ROUNDS: z.coerce.number().default(12),
  PASSWORD_MIN_LENGTH: z.coerce.number().default(8),
  PASSWORD_RESET_EXPIRES_IN: z.string().default('1h'),
  EMAIL_VERIFICATION_EXPIRES_IN: z.string().default('24h'),
  ACCOUNT_LOCKOUT_ATTEMPTS: z.coerce.number().default(5),
  ACCOUNT_LOCKOUT_DURATION_MINUTES: z.coerce.number().default(30),
  
  // CORS
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:8101'),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z.string().default('false').transform((v) => v === 'true'),
  COOKIE_SECRET: z.string().default('please-change-this-cookie-secret-in-production'),
  CSRF_ENABLED: z.string().transform(v => v !== 'false').default('true'),
  RATE_LIMIT_MAX: z.coerce.number().default(300),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  
  // OpenTelemetry
  OTEL_ENABLED: z.string().transform(v => v === 'true').default('false'),
  OTEL_COLLECTOR_URL: z.string().default('http://localhost:4318'),
  
  // Azure AD (optional for SSO)
  AZURE_AD_TENANT_ID: z.string().optional(),
  AZURE_AD_CLIENT_ID: z.string().optional(),
  AZURE_AD_CLIENT_SECRET: z.string().optional(),
  AZURE_AD_REDIRECT_URI: z.string().url().optional(),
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
