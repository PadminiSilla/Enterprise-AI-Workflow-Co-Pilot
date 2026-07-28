import type { FastifyInstance } from 'fastify';
import { AuthController } from '../controllers/AuthController';
import { OAuthController } from '../controllers/OAuthController';
import { OidcController } from '../controllers/OidcController';
import { ScimController } from '../controllers/ScimController';
import { IdentityAdminController } from '../controllers/IdentityAdminController';
import { authRouteSchemas } from '../schemas/authSchemas';
import { enforceTenantScope, policy } from '../middleware/rbac';

export async function registerAuthRoutes(app: FastifyInstance) {
  app.get('/api/v1/auth/csrf-token', async (_request, reply) => {
    return { success: true, data: { csrfToken: await reply.generateCsrf() } };
  });

  app.post('/api/v1/auth/sign-up', { schema: authRouteSchemas.signUp }, AuthController.signUp);
  app.post('/api/v1/auth/sign-in', { schema: authRouteSchemas.signIn }, AuthController.signIn);
  app.post('/api/v1/auth/refresh', AuthController.refresh);
  app.post('/api/v1/auth/logout', { onRequest: [app.authenticate] }, AuthController.logout);
  app.post('/register', { schema: authRouteSchemas.signUp }, AuthController.signUp);
  app.post('/login', { schema: authRouteSchemas.signIn }, AuthController.signIn);
  app.post('/refresh', AuthController.refresh);
  app.post('/logout', { onRequest: [app.authenticate] }, AuthController.logout);

  app.post('/api/v1/auth/password-reset', AuthController.requestPasswordReset);
  app.post('/api/v1/auth/password-reset/confirm', AuthController.resetPassword);
  app.post('/api/v1/auth/email/verify', AuthController.verifyEmail);
  app.post('/forgot-password', AuthController.requestPasswordReset);
  app.post('/reset-password', AuthController.resetPassword);
  app.post('/verify-email', AuthController.verifyEmail);

  app.get('/api/v1/auth/azure/authorize', AuthController.azureAuthorize);
  app.post('/api/v1/auth/azure/callback', AuthController.azureCallback);
  app.get('/api/v1/auth/oauth/:provider/authorize', OAuthController.authorize);
  app.post('/api/v1/auth/oauth/:provider/callback', OAuthController.callback);

  app.get('/api/v1/auth/me', { onRequest: [app.authenticate] }, AuthController.getMe);
  app.get('/me', { onRequest: [app.authenticate] }, AuthController.getMe);
  app.get('/api/v1/auth/devices', { onRequest: [app.authenticate] }, AuthController.listDevices);
  app.post('/api/v1/auth/mfa/totp/setup', { onRequest: [app.authenticate] }, AuthController.setupMfa);
  app.post('/api/v1/auth/mfa/totp/verify', { onRequest: [app.authenticate] }, AuthController.verifyMfa);

  app.get('/.well-known/openid-configuration', OidcController.discovery);
  app.get('/api/v1/oidc/jwks', OidcController.jwks);
  app.get('/api/v1/oidc/userinfo', { onRequest: [app.authenticate] }, OidcController.userInfo);

  app.post('/api/v1/tenants/:tenantId/scim-tokens', {
    onRequest: [app.authenticate, enforceTenantScope(), policy({ permissions: ['scim:write'] })],
  }, ScimController.createToken);
  app.get('/api/v1/tenants/:tenantId/oauth-providers', {
    onRequest: [app.authenticate, enforceTenantScope(), policy({ permissions: ['identity:read'] })],
  }, IdentityAdminController.listOAuthProviders);
  app.put('/api/v1/tenants/:tenantId/oauth-providers', {
    onRequest: [app.authenticate, enforceTenantScope(), policy({ permissions: ['identity:write'] })],
  }, IdentityAdminController.upsertOAuthProvider);
  app.get('/api/v1/tenants/:tenantId/sso-connections', {
    onRequest: [app.authenticate, enforceTenantScope(), policy({ permissions: ['identity:read'] })],
  }, IdentityAdminController.listSsoConnections);
  app.put('/api/v1/tenants/:tenantId/sso-connections', {
    onRequest: [app.authenticate, enforceTenantScope(), policy({ permissions: ['identity:write'] })],
  }, IdentityAdminController.upsertSsoConnection);
  app.get('/scim/v2/ServiceProviderConfig', ScimController.serviceProviderConfig);
  app.get('/scim/v2/Users', ScimController.listUsers);
  app.post('/scim/v2/Users', ScimController.createUser);
  app.get('/scim/v2/Users/:id', ScimController.getUser);
  app.put('/scim/v2/Users/:id', ScimController.replaceUser);
  app.delete('/scim/v2/Users/:id', ScimController.deleteUser);

  app.get(
    '/api/v1/tenants/:tenantId/audit-logs/example',
    {
      onRequest: [app.authenticate, policy({ permissions: ['audit:read'] })],
    },
    async (request) => ({
      success: true,
      data: {
        message: 'Example protected route',
        tenantId: (request.params as { tenantId: string }).tenantId,
        actor: request.auth,
      },
    })
  );
}
