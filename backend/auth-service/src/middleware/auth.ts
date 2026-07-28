import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fastifyJwt from '@fastify/jwt';
import { config } from '../config';
import { AuthError, type AuthContext, type PolicyRequirement } from '../types';
import { RedisSessionStore } from '../services/RedisSessionStore';
import logger from '../utils/logger';

export async function registerAuthMiddleware(app: FastifyInstance) {
  await app.register(fastifyJwt, {
    secret: config.JWT_SECRET,
  });

  app.decorate('authenticate', async (request: FastifyRequest, _reply: FastifyReply) => {
    try {
      const payload = await request.jwtVerify<{
        sub: string;
        tenantId: string;
        email: string;
        roles: string[];
        permissions: string[];
        sessionId: string;
      }>({ issuer: config.JWT_ISSUER, audience: config.JWT_AUDIENCE } as any);

      if (await RedisSessionStore.isSessionRevoked(payload.sessionId)) {
        throw new AuthError('INVALID_TOKEN', 401, 'Session has been revoked');
      }

      request.auth = {
        sessionId: payload.sessionId,
        userId: payload.sub,
        tenantId: payload.tenantId,
        email: payload.email,
        roles: payload.roles ?? [],
        permissions: payload.permissions ?? [],
      } satisfies AuthContext;
    } catch (error) {
      logger.warn({ error }, 'JWT verification failed');
      if (error instanceof AuthError) throw error;
      throw new AuthError('INVALID_TOKEN', 401, 'Invalid or missing authentication token');
    }
  });

  app.decorate('authorize', (policy: PolicyRequirement) => {
    return async (request: FastifyRequest) => {
      const auth = request.auth;
      if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');

      const roleAllowed = !policy.roles?.length || auth.roles.some((role) => policy.roles?.includes(role));
      const requiredPermissions = policy.permissions ?? [];
      const permissionAllowed =
        requiredPermissions.length === 0 ||
        (policy.requireAllPermissions
          ? requiredPermissions.every((permission) => auth.permissions.includes(permission))
          : requiredPermissions.some((permission) => auth.permissions.includes(permission)));

      if (!roleAllowed || !permissionAllowed) {
        throw new AuthError('PERMISSION_DENIED', 403, 'Insufficient tenant-scoped permissions');
      }
    };
  });
}
