import { randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { AuthError, type RequestMetadata } from '../types';
import { getPrismaClient } from '../utils/db';
import { AuthService } from '../services/AuthService';
import { getRedisClient } from '../services/RedisSessionStore';
import { config } from '../config';

export class OAuthService {
  static async authorize(input: { tenantSlug: string; providerName: string; redirectUri?: string }) {
    const prisma = getPrismaClient();
    const provider = await prisma.oAuthProvider.findFirst({
      where: { name: input.providerName, enabled: true, tenant: { slug: input.tenantSlug } },
      include: { tenant: true },
    });
    if (!provider) throw new AuthError('TENANT_NOT_FOUND', 404, 'OAuth provider not configured');

    const state = randomUUID();
    const redirectUri = input.redirectUri ?? `${config.PUBLIC_BASE_URL}/api/v1/auth/oauth/${provider.name}/callback`;
    const redis = await getRedisClient();
    await redis.set(
      `oauth:state:${state}`,
      JSON.stringify({ providerId: provider.id, tenantId: provider.tenantId, redirectUri }),
      { EX: 600 }
    );

    const url = new URL(provider.authorizationUrl);
    url.searchParams.set('client_id', provider.clientId);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', provider.scopes.join(' '));
    url.searchParams.set('state', state);
    return { authorizationUrl: url.toString(), state };
  }

  static async callback(app: FastifyInstance, input: { code: string; state: string; metadata?: RequestMetadata }) {
    const redis = await getRedisClient();
    const raw = await redis.get(`oauth:state:${input.state}`);
    if (!raw) throw new AuthError('INVALID_REQUEST', 400, 'Invalid OAuth state');
    await redis.del(`oauth:state:${input.state}`);

    const state = JSON.parse(raw) as { providerId: string; tenantId: string; redirectUri: string };
    const prisma = getPrismaClient();
    const provider = await prisma.oAuthProvider.findUnique({ where: { id: state.providerId } });
    if (!provider || !provider.enabled) throw new AuthError('INVALID_REQUEST', 400, 'OAuth provider disabled');

    const tokenResponse = await fetch(provider.tokenUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: input.code,
        redirect_uri: state.redirectUri,
        client_id: provider.clientId,
        ...(provider.clientSecret ? { client_secret: provider.clientSecret } : {}),
      }),
    });
    if (!tokenResponse.ok) throw new AuthError('INVALID_REQUEST', 502, 'OAuth token exchange failed');
    const tokens = (await tokenResponse.json()) as { access_token?: string; id_token?: string };

    const profile = await this.loadProfile(provider.userInfoUrl, tokens.access_token, tokens.id_token);
    const subject = String(profile.sub ?? profile.id ?? '');
    const email = String(profile.email ?? '').toLowerCase();
    if (!subject || !email) throw new AuthError('INVALID_REQUEST', 502, 'OAuth profile missing subject or email');

    const user = await prisma.$transaction(async (tx: any) => {
      const existingIdentity = await tx.oAuthIdentity.findUnique({
        where: { providerId_subject: { providerId: provider.id, subject } },
        include: { user: true },
      });
      if (existingIdentity) return existingIdentity.user;

      const existingUser = await tx.user.upsert({
        where: { email },
        update: { emailVerified: true, emailVerifiedAt: new Date(), status: 'active' },
        create: {
          email,
          emailVerified: true,
          emailVerifiedAt: new Date(),
          status: 'active',
          firstName: typeof profile.given_name === 'string' ? profile.given_name : undefined,
          lastName: typeof profile.family_name === 'string' ? profile.family_name : undefined,
        },
      });
      const role = await tx.role.findFirst({ where: { tenantId: state.tenantId, name: 'Admin' } });
      if (role) {
        await tx.tenantMembership.upsert({
          where: { tenantId_userId: { tenantId: state.tenantId, userId: existingUser.id } },
          update: { status: 'active' },
          create: { tenantId: state.tenantId, userId: existingUser.id, roleId: role.id, status: 'active', acceptedAt: new Date() },
        });
      }
      await tx.oAuthIdentity.create({
        data: { providerId: provider.id, userId: existingUser.id, subject, email, profileJson: JSON.stringify(profile) },
      });
      return existingUser;
    });

    return AuthService.issueForUser(app, { tenantId: state.tenantId, userId: user.id, metadata: input.metadata });
  }

  private static async loadProfile(userInfoUrl?: string | null, accessToken?: string, idToken?: string) {
    if (userInfoUrl && accessToken) {
      const response = await fetch(userInfoUrl, { headers: { authorization: `Bearer ${accessToken}` } });
      if (response.ok) return (await response.json()) as Record<string, unknown>;
    }
    if (idToken) {
      const payload = idToken.split('.')[1];
      if (payload) return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
    }
    return {};
  }
}
