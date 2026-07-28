import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import fastifyJwt from '@fastify/jwt';
import { config } from '../config';
import logger from '../utils/logger';
import type { JwtPayload, RequestWithTenant } from '../types';

export async function registerAuthMiddleware(app: FastifyInstance) {
  await app.register(fastifyJwt, {
    secret: config.JWT_SECRET,
    sign: {
      expiresIn: '24h',
    },
  });

  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      logger.warn({ error: err }, 'JWT verification failed');
      reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid or missing authentication token',
        },
      });
    }
  });
}

export function authGuard(app: FastifyInstance) {
  return app.decorate('authGuard', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
      const payload = request.user as unknown as JwtPayload;
      (request as unknown as RequestWithTenant).tenant = {
        tenantId: payload.tenantId,
        userId: payload.sub,
        userEmail: payload.email,
        roles: payload.roles,
        permissions: payload.permissions,
      };
      (request as unknown as RequestWithTenant).user = {
        id: payload.sub,
        email: payload.email,
      };
    } catch (err) {
      logger.warn({ error: err }, 'Auth guard verification failed');
      reply.status(401).send({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        },
      });
    }
  });
}

export function requirePermission(permission: string) {
  return (app: FastifyInstance) => {
    app.decorate('requirePermission', async (request: FastifyRequest, reply: FastifyReply) => {
      const req = request as unknown as RequestWithTenant;
      if (!req.tenant?.permissions?.includes(permission)) {
        logger.warn(
          { userId: req.user?.id, requiredPermission: permission },
          'Permission denied'
        );
        reply.status(403).send({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: `Required permission not granted: ${permission}`,
          },
        });
      }
    });
  };
}
