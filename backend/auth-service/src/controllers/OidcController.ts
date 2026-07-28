import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthError } from '../types';
import { OidcService } from '../oidc/OidcService';

export class OidcController {
  static async discovery(_request: FastifyRequest, reply: FastifyReply) {
    reply.send(OidcService.discovery());
  }

  static async jwks(_request: FastifyRequest, reply: FastifyReply) {
    reply.send(OidcService.jwks());
  }

  static async userInfo(request: FastifyRequest, reply: FastifyReply) {
    if (!request.auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');
    reply.send(OidcService.userInfo(request.auth));
  }
}
