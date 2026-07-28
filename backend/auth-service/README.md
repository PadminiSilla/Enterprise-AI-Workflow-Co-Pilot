# Identity Service

Production-grade Fastify identity service for the Enterprise AI Workflow Platform.

## Stack

- Node.js 20, TypeScript, Fastify
- PostgreSQL with Prisma migrations
- Redis for refresh-token revocation, OAuth state, sessions, and permission cache
- JWT access tokens with refresh-token rotation
- Tenant-aware RBAC, MFA/TOTP, SCIM, OAuth/OIDC, SSO configuration, audit logging, and device tracking
- OpenAPI UI at `/docs`

## Capabilities

- User registration, login, logout, `/me`
- Email verification and password reset
- JWT access token issuance and opaque refresh-token rotation
- Tenant memberships, tenant identity policy, RBAC hooks, and tenant-scope enforcement
- MFA/TOTP enrollment and login verification
- Device fingerprint tracking per tenant/user
- OAuth provider authorization and callback flow
- OIDC discovery, JWKS metadata, and userinfo endpoint
- SSO connection persistence for enterprise IdP configuration
- SCIM 2.0 user provisioning with tenant-scoped bearer tokens
- Audit logs for sensitive identity events

## Local Development

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Default service URL: `http://localhost:8101`

OpenAPI UI: `http://localhost:8101/docs`

## Environment

Copy `.env.example` to `.env` and set production secrets.

Required production settings:

```env
DATABASE_URL=postgresql://copilot:copilot@postgres:5432/copilot
REDIS_URL=redis://redis:6379
PUBLIC_BASE_URL=https://identity.example.com
JWT_SECRET=replace-with-strong-32-plus-character-secret
JWT_ISSUER=enterprise-ai-workflow-copilot
JWT_AUDIENCE=enterprise-ai-workflow-copilot-api
COOKIE_SECURE=true
CSRF_ENABLED=true
```

## Primary APIs

- `POST /register`
- `POST /login`
- `POST /refresh`
- `POST /logout`
- `POST /verify-email`
- `POST /forgot-password`
- `POST /reset-password`
- `GET /me`

Versioned routes are also available under `/api/v1/auth/*`.

Additional enterprise APIs:

- `POST /api/v1/auth/mfa/totp/setup`
- `POST /api/v1/auth/mfa/totp/verify`
- `GET /api/v1/auth/devices`
- `GET /api/v1/auth/oauth/:provider/authorize`
- `POST /api/v1/auth/oauth/:provider/callback`
- `GET|PUT /api/v1/tenants/:tenantId/oauth-providers`
- `GET|PUT /api/v1/tenants/:tenantId/sso-connections`
- `GET /.well-known/openid-configuration`
- `GET /api/v1/oidc/jwks`
- `GET /api/v1/oidc/userinfo`
- `POST /api/v1/tenants/:tenantId/scim-tokens`
- `GET /scim/v2/ServiceProviderConfig`
- `GET|POST /scim/v2/Users`
- `GET|PUT|DELETE /scim/v2/Users/:id`

## RBAC Hooks

```ts
app.get(
  '/api/v1/tenants/:tenantId/audit-logs',
  {
    onRequest: [
      app.authenticate,
      enforceTenantScope(),
      policy({ permissions: ['audit:read'] }),
    ],
  },
  handler
);
```

## Verification

```bash
npm run db:generate
npm run type-check
npm test
npm run build
```

## Security Notes

- Passwords are hashed with bcrypt.
- Refresh tokens are opaque, SHA-256 hashed at rest, rotated on refresh, and revoked on logout/password reset.
- Access tokens are short-lived JWTs with issuer and audience checks.
- MFA uses standards-compatible TOTP with backup-code storage.
- SCIM tokens are shown once, stored hashed, and scoped to a tenant.
- Production deployments should provide email delivery for verification and reset tokens; development responses include tokens to support local testing.
