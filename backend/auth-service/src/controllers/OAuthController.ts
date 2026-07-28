import type { FastifyReply, FastifyRequest } from 'fastify';
import { OAuthService } from '../oauth/OAuthService';
import { oauthAuthorizeSchema, oauthCallbackSchema, parseBody } from '../schemas/authSchemas';
import { config } from '../config';

function metadata(request: FastifyRequest) {
  const userAgent = request.headers['user-agent'];
  return {
    ipAddress: request.ip,
    userAgent: Array.isArray(userAgent) ? userAgent.join(',') : userAgent,
    traceId: request.id,
  };
}

function setRefreshCookie(reply: FastifyReply, refreshToken: string) {
  reply.setCookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: config.COOKIE_SECURE,
    sameSite: 'strict',
    path: '/api/v1/auth',
    domain: config.COOKIE_DOMAIN,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export class OAuthController {
  static async authorize(request: FastifyRequest, reply: FastifyReply) {
    const params = request.params as { provider: string };
    const query = parseBody(oauthAuthorizeSchema, { ...(request.query as object), provider: params.provider });
    const result = await OAuthService.authorize({
      tenantSlug: query.tenantSlug,
      providerName: params.provider,
      redirectUri: query.redirectUri,
    });
    reply.send({ success: true, data: result });
  }

  static async callback(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(oauthCallbackSchema, request.body ?? request.query);
    const result = await OAuthService.callback(request.server, { ...body, metadata: metadata(request) });
    setRefreshCookie(reply, result.refreshToken);
    reply.send({
      success: true,
      data: {
        accessToken: result.accessToken,
        expiresIn: result.expiresIn,
        user: result.user,
        tenant: { id: result.tenant.id, name: result.tenant.name, slug: result.tenant.slug },
      },
    });
  }
}
