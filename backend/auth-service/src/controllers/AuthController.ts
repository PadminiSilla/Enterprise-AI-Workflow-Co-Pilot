import type { FastifyReply, FastifyRequest } from 'fastify';
import { AuthService } from '../services/AuthService';
import {
  azureCallbackSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  parseBody,
  mfaSetupSchema,
  mfaVerifySchema,
  refreshSchema,
  signInSchema,
  signUpSchema,
  verifyEmailSchema,
} from '../schemas/authSchemas';
import { config } from '../config';
import { AuthError } from '../types';
import { MfaService } from '../mfa/MfaService';
import { DeviceService } from '../sessions/DeviceService';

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

export class AuthController {
  static async signUp(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(signUpSchema, request.body);
    const result = await AuthService.signUp(body, metadata(request));

    reply.status(201).send({
      success: true,
      data: {
        user: result.user,
        tenant: { id: result.tenant.id, name: result.tenant.name, slug: result.tenant.slug },
        emailVerificationToken: config.NODE_ENV === 'production' ? undefined : result.emailVerificationToken,
      },
    });
  }

  static async signIn(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(signInSchema, request.body);
    const result = await AuthService.signIn(request.server, body, metadata(request));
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

  static async refresh(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(refreshSchema, request.body ?? {});
    const refreshToken = body.refreshToken || request.cookies.refresh_token;
    if (!refreshToken) throw new AuthError('INVALID_TOKEN', 401, 'Missing refresh token');

    const result = await AuthService.refresh(request.server, refreshToken, metadata(request));
    setRefreshCookie(reply, result.refreshToken);
    reply.send({ success: true, data: { accessToken: result.accessToken, expiresIn: result.expiresIn } });
  }

  static async getMe(request: FastifyRequest, reply: FastifyReply) {
    reply.send({ success: true, data: request.auth });
  }

  static async listDevices(request: FastifyRequest, reply: FastifyReply) {
    const auth = request.auth;
    if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');
    const devices = await DeviceService.listForUser(auth.tenantId, auth.userId);
    reply.send({ success: true, data: { devices } });
  }

  static async setupMfa(request: FastifyRequest, reply: FastifyReply) {
    const auth = request.auth;
    if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');
    const body = parseBody(mfaSetupSchema, request.body ?? {});
    const result = await MfaService.setupTotp({
      tenantId: auth.tenantId,
      userId: auth.userId,
      email: auth.email,
      label: body.label,
      metadata: metadata(request),
    });
    reply.status(201).send({ success: true, data: result });
  }

  static async verifyMfa(request: FastifyRequest, reply: FastifyReply) {
    const auth = request.auth;
    if (!auth) throw new AuthError('INVALID_TOKEN', 401, 'Authentication required');
    const body = parseBody(mfaVerifySchema, request.body);
    await MfaService.activateTotp({
      tenantId: auth.tenantId,
      userId: auth.userId,
      factorId: body.factorId,
      code: body.code,
      metadata: metadata(request),
    });
    reply.send({ success: true, data: { message: 'MFA factor verified' } });
  }

  static async logout(request: FastifyRequest, reply: FastifyReply) {
    await AuthService.logout(request.auth?.sessionId, request.cookies.refresh_token, metadata(request));
    reply.clearCookie('refresh_token', { path: '/api/v1/auth', domain: config.COOKIE_DOMAIN });
    reply.send({ success: true, data: { message: 'Logged out successfully' } });
  }

  static async requestPasswordReset(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(passwordResetRequestSchema, request.body);
    const result = await AuthService.requestPasswordReset(body.email, body.tenantSlug, metadata(request));
    reply.send({
      success: true,
      data: {
        message: 'If an account exists, a password reset email will be sent',
        resetToken: config.NODE_ENV === 'production' ? undefined : result.token,
      },
    });
  }

  static async resetPassword(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(passwordResetConfirmSchema, request.body);
    await AuthService.resetPassword(body.token, body.newPassword, metadata(request));
    reply.send({ success: true, data: { message: 'Password reset successfully' } });
  }

  static async verifyEmail(request: FastifyRequest, reply: FastifyReply) {
    const body = parseBody(verifyEmailSchema, request.body);
    const user = await AuthService.verifyEmail(body.token, metadata(request));
    reply.send({ success: true, data: { user } });
  }

  static async azureAuthorize(_request: FastifyRequest, reply: FastifyReply) {
    if (!config.AZURE_AD_TENANT_ID || !config.AZURE_AD_CLIENT_ID || !config.AZURE_AD_REDIRECT_URI) {
      throw new AuthError('INVALID_REQUEST', 501, 'Azure AD SSO is not configured');
    }

    const url = new URL(`https://login.microsoftonline.com/${config.AZURE_AD_TENANT_ID}/oauth2/v2.0/authorize`);
    url.searchParams.set('client_id', config.AZURE_AD_CLIENT_ID);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('redirect_uri', config.AZURE_AD_REDIRECT_URI);
    url.searchParams.set('scope', 'openid email profile');
    reply.send({ success: true, data: { authorizationUrl: url.toString() } });
  }

  static async azureCallback(request: FastifyRequest, _reply: FastifyReply) {
    parseBody(azureCallbackSchema, request.body);
    throw new AuthError(
      'INVALID_REQUEST',
      501,
      'Azure AD callback exchange requires Microsoft Graph token exchange configuration'
    );
  }
}
