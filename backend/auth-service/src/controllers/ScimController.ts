import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthError } from '../types';
import { createScimTokenSchema, parseBody } from '../schemas/authSchemas';
import { ScimService } from '../scim/ScimService';

function metadata(request: FastifyRequest) {
  const userAgent = request.headers['user-agent'];
  return {
    ipAddress: request.ip,
    userAgent: Array.isArray(userAgent) ? userAgent.join(',') : userAgent,
    traceId: request.id,
  };
}

export class ScimController {
  static async createToken(request: FastifyRequest, reply: FastifyReply) {
    if (!request.auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');
    const body = parseBody(createScimTokenSchema, request.body);
    const token = await ScimService.createToken({
      tenantId: request.auth.tenantId,
      actorUserId: request.auth.userId,
      label: body.label,
      expiresAt: body.expiresAt,
      metadata: metadata(request),
    });
    reply.status(201).send({ success: true, data: token });
  }

  static async serviceProviderConfig(_request: FastifyRequest, reply: FastifyReply) {
    reply.send({
      schemas: ['urn:ietf:params:scim:schemas:core:2.0:ServiceProviderConfig'],
      patch: { supported: true },
      bulk: { supported: false },
      filter: { supported: true, maxResults: 200 },
      changePassword: { supported: false },
      sort: { supported: true },
      etag: { supported: false },
      authenticationSchemes: [{ type: 'oauthbearertoken', name: 'Bearer Token' }],
    });
  }

  static async listUsers(request: FastifyRequest, reply: FastifyReply) {
    const token = await ScimService.authenticate(request.headers.authorization);
    reply.send(await ScimService.listUsers(token.tenantId));
  }

  static async getUser(request: FastifyRequest, reply: FastifyReply) {
    const token = await ScimService.authenticate(request.headers.authorization);
    reply.send(await ScimService.getUser(token.tenantId, (request.params as { id: string }).id));
  }

  static async createUser(request: FastifyRequest, reply: FastifyReply) {
    const token = await ScimService.authenticate(request.headers.authorization);
    const user = await ScimService.upsertUser(token.tenantId, request.body);
    reply.status(201).send(user);
  }

  static async replaceUser(request: FastifyRequest, reply: FastifyReply) {
    const token = await ScimService.authenticate(request.headers.authorization);
    reply.send(await ScimService.upsertUser(token.tenantId, { ...(request.body as object), id: (request.params as { id: string }).id }));
  }

  static async deleteUser(request: FastifyRequest, reply: FastifyReply) {
    const token = await ScimService.authenticate(request.headers.authorization);
    await ScimService.deleteUser(token.tenantId, (request.params as { id: string }).id);
    reply.status(204).send();
  }
}
