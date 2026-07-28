import { z } from 'zod';

export const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1).max(80).optional(),
  lastName: z.string().min(1).max(80).optional(),
  tenantName: z.string().min(2).max(120).optional(),
  tenantSlug: z.string().regex(/^[a-z0-9-]+$/).optional(),
});

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  tenantSlug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  mfaCode: z.string().regex(/^\d{6}$/).optional(),
  deviceFingerprint: z.string().min(16).max(256).optional(),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(40).optional(),
});

export const passwordResetRequestSchema = z.object({
  email: z.string().email(),
  tenantSlug: z.string().regex(/^[a-z0-9-]+$/).optional(),
});

export const passwordResetConfirmSchema = z.object({
  token: z.string().min(40),
  newPassword: z.string().min(8),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(40),
});

export const azureCallbackSchema = z.object({
  code: z.string().min(8),
  state: z.string().optional(),
  tenantSlug: z.string().regex(/^[a-z0-9-]+$/).optional(),
});

export const mfaSetupSchema = z.object({
  label: z.string().min(1).max(80).optional(),
});

export const mfaVerifySchema = z.object({
  factorId: z.string().min(1),
  code: z.string().regex(/^\d{6}$/),
});

export const oauthAuthorizeSchema = z.object({
  provider: z.string().min(1),
  tenantSlug: z.string().regex(/^[a-z0-9-]+$/),
  redirectUri: z.string().url().optional(),
});

export const oauthCallbackSchema = z.object({
  code: z.string().min(8),
  state: z.string().min(16),
});

export const scimPatchSchema = z.object({
  schemas: z.array(z.string()).optional(),
  Operations: z.array(
    z.object({
      op: z.string(),
      path: z.string().optional(),
      value: z.unknown().optional(),
    })
  ),
});

export const createScimTokenSchema = z.object({
  label: z.string().min(1).max(120),
  expiresAt: z.string().datetime().optional(),
});

export const oauthProviderConfigSchema = z.object({
  name: z.string().min(1).max(80),
  providerType: z.string().min(1).max(40),
  clientId: z.string().min(1),
  clientSecret: z.string().optional(),
  authorizationUrl: z.string().url(),
  tokenUrl: z.string().url(),
  userInfoUrl: z.string().url().optional(),
  issuer: z.string().url().optional(),
  scopes: z.array(z.string()).default(['openid', 'email', 'profile']),
  enabled: z.boolean().default(true),
});

export const ssoConnectionSchema = z.object({
  name: z.string().min(1).max(80),
  protocol: z.enum(['oidc', 'saml']),
  issuer: z.string().min(1),
  entryPoint: z.string().url(),
  certificate: z.string().optional(),
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
  defaultRoleId: z.string().optional(),
  enabled: z.boolean().default(true),
});

export function parseBody<T>(schema: z.ZodSchema<T>, value: unknown): T {
  return schema.parse(value);
}

export const authRouteSchemas = {
  signUp: {
    tags: ['auth'],
    body: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8 },
        firstName: { type: 'string' },
        lastName: { type: 'string' },
        tenantName: { type: 'string' },
        tenantSlug: { type: 'string' },
      },
    },
  },
  signIn: {
    tags: ['auth'],
    body: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string' },
        tenantSlug: { type: 'string' },
        mfaCode: { type: 'string' },
        deviceFingerprint: { type: 'string' },
      },
    },
  },
};
