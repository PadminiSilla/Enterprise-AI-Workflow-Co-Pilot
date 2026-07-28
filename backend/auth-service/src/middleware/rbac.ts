import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthError, type PolicyRequirement } from '../types';

export function requirePermissions(permissions: string[], requireAllPermissions = true) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    const auth = request.auth;
    if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');

    const allowed = requireAllPermissions
      ? permissions.every((permission) => auth.permissions.includes(permission))
      : permissions.some((permission) => auth.permissions.includes(permission));

    if (!allowed) {
      throw new AuthError('PERMISSION_DENIED', 403, 'Required permission not granted');
    }
  };
}

export function requireRoles(roles: string[]) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    const auth = request.auth;
    if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');

    if (!auth.roles.some((role) => roles.includes(role))) {
      throw new AuthError('PERMISSION_DENIED', 403, 'Required role not granted');
    }
  };
}

export function enforceTenantScope(paramName = 'tenantId') {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    const auth = request.auth;
    const tenantId = (request.params as Record<string, string | undefined>)[paramName];
    if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');
    if (tenantId && tenantId !== auth.tenantId) {
      throw new AuthError('PERMISSION_DENIED', 403, 'Tenant scope mismatch');
    }
  };
}

export function policy(requirement: PolicyRequirement) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    if (!request.server.authorize) {
      throw new AuthError('INTERNAL_ERROR', 500, 'Authorization middleware is not registered');
    }
    await request.server.authorize(requirement)(request, _reply);
  };
}

export async function registerRbacMiddleware() {
  return;
}
