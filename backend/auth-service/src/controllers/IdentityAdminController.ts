import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthError } from '../types';
import { getPrismaClient } from '../utils/db';
import { oauthProviderConfigSchema, parseBody, ssoConnectionSchema } from '../schemas/authSchemas';

function tenantId(request: FastifyRequest) {
  const id = (request.params as { tenantId?: string }).tenantId;
  if (!id) throw new AuthError('INVALID_REQUEST', 400, 'Tenant id is required');
  return id;
}

export class IdentityAdminController {
  static async listOAuthProviders(request: FastifyRequest, reply: FastifyReply) {
    const providers = await getPrismaClient().oAuthProvider.findMany({
      where: { tenantId: tenantId(request) },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        providerType: true,
        clientId: true,
        authorizationUrl: true,
        tokenUrl: true,
        userInfoUrl: true,
        issuer: true,
        scopes: true,
        enabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    reply.send({ success: true, data: { providers } });
  }

  static async upsertOAuthProvider(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(oauthProviderConfigSchema, request.body);
    const provider = await getPrismaClient().oAuthProvider.upsert({
      where: { tenantId_name: { tenantId: tenantId(request), name: body.name } },
      update: body,
      create: { ...body, tenantId: tenantId(request) },
    });
    reply.status(201).send({ success: true, data: { provider: { ...provider, clientSecret: undefined } } });
  }

  static async listSsoConnections(request: FastifyRequest, reply: FastifyReply) {
    const connections = await getPrismaClient().ssoConnection.findMany({
      where: { tenantId: tenantId(request) },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        protocol: true,
        issuer: true,
        entryPoint: true,
        defaultRoleId: true,
        enabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    reply.send({ success: true, data: { connections } });
  }

  static async upsertSsoConnection(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(ssoConnectionSchema, request.body);
    const connection = await getPrismaClient().ssoConnection.upsert({
      where: { tenantId_name: { tenantId: tenantId(request), name: body.name } },
      update: body,
      create: { ...body, tenantId: tenantId(request) },
    });
    reply.status(201).send({ success: true, data: { connection: { ...connection, clientSecret: undefined } } });
  }
}
