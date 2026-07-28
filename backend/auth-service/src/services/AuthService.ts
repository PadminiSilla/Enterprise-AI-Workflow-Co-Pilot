import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'node:crypto';
import { getPrismaClient } from '../utils/db';
import { PasswordService } from '../utils/password';
import { addMinutes, addSeconds, parseDurationToSeconds } from '../utils/time';
import { createOpaqueToken, createTenantSlug, hashToken } from '../utils/token';
import { buildAccessTokenClaims, accessTokenTtlSeconds, JwtService } from '../utils/jwt';
import { config } from '../config';
import { AuthError, type RequestMetadata, type SignInRequest, type SignUpRequest } from '../types';
import * as RedisSessionStore from './RedisSessionStore';
import { AuditService } from './AuditService';
import { MfaService } from '../mfa/MfaService';
import { DeviceService } from '../sessions/DeviceService';

export class AuthService {
  static async signUp(req: SignUpRequest, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const email = req.email.toLowerCase().trim();

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new AuthError('USER_ALREADY_EXISTS', 409, 'User with this email already exists');
    }

    return prisma.$transaction(async (tx: any) => {
      const passwordHash = await PasswordService.hash(req.password);
      const tenant = req.tenantSlug
        ? await tx.tenant.findUnique({ where: { slug: req.tenantSlug } })
        : await tx.tenant.create({
            data: {
              name: req.tenantName || `${req.firstName || 'My'} Workspace`,
              slug: createTenantSlug(req.tenantName || req.firstName),
            },
          });

      if (!tenant) {
        throw new AuthError('TENANT_NOT_FOUND', 404, 'Tenant not found');
      }
      await this.enforceTenantSignupPolicy(tenant.id, email, tx);

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          firstName: req.firstName,
          lastName: req.lastName,
          status: 'pending_verification',
        },
      });

      const adminRole = await this.ensureRolePack(tenant.id, tx);
      await tx.tenantMembership.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          roleId: adminRole.id,
          status: 'active',
          acceptedAt: new Date(),
        },
      });

      const verificationToken = createOpaqueToken();
      await tx.emailVerification.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          token: hashToken(verificationToken),
          expiresAt: addSeconds(parseDurationToSeconds(config.EMAIL_VERIFICATION_EXPIRES_IN)),
        },
      });

      await tx.auditLog.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          action: 'user.signup',
          resource: 'user',
          resourceId: user.id,
          ipAddress: metadata.ipAddress,
          userAgent: metadata.userAgent,
          details: metadata.traceId ? JSON.stringify({ traceId: metadata.traceId }) : undefined,
        },
      });

      return {
        user: this.serializeUser(user),
        tenant,
        emailVerificationToken: verificationToken,
      };
    });
  }

  static async signIn(app: FastifyInstance, req: SignInRequest, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const email = req.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      throw new AuthError('INVALID_CREDENTIALS', 401, 'Invalid email or password');
    }

    if (user.accountLockedUntil && user.accountLockedUntil > new Date()) {
      throw new AuthError('ACCOUNT_LOCKED', 429, 'Account is temporarily locked', {
        lockedUntil: user.accountLockedUntil,
      });
    }

    const validPassword = await PasswordService.compare(req.password, user.passwordHash);
    if (!validPassword) {
      await this.recordFailedLoginAttempt(user.id);
      throw new AuthError('INVALID_CREDENTIALS', 401, 'Invalid email or password');
    }

    if (!user.emailVerified) {
      throw new AuthError('EMAIL_NOT_VERIFIED', 403, 'Please verify your email address');
    }

    const membership = await this.resolveMembership(user.id, req.tenantSlug);
    const mfaVerified = await MfaService.assertLoginMfa({
      tenantId: membership.tenantId,
      userId: user.id,
      code: req.mfaCode,
      metadata,
    });
    const rolesAndPermissions = await this.getUserRolesAndPermissions(user.id, membership.tenantId);
    const device = await DeviceService.upsertDevice({
      tenantId: membership.tenantId,
      userId: user.id,
      fingerprint: req.deviceFingerprint,
      metadata,
    });
    const tokenPair = await this.issueTokenPair(app, {
      userId: user.id,
      tenantId: membership.tenantId,
      email: user.email,
      roles: rolesAndPermissions.roles,
      permissions: rolesAndPermissions.permissions,
      deviceId: device.id,
      mfaVerifiedAt: mfaVerified ? new Date() : undefined,
      metadata,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: {
        loginCount: { increment: 1 },
        failedLoginAttempts: 0,
        lastLoginAt: new Date(),
        lastLoginIp: metadata.ipAddress,
        accountLockedUntil: null,
        accountLockReason: null,
      },
    });

    await AuditService.record({
      tenantId: membership.tenantId,
      userId: user.id,
      action: 'user.login',
      resource: 'session',
      resourceId: tokenPair.sessionId,
      metadata,
    });

    return { ...tokenPair, user: this.serializeUser(user), tenant: membership.tenant };
  }

  static async refresh(app: FastifyInstance, refreshToken: string, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const tokenHash = JwtService.hashToken(refreshToken);
    const session = await prisma.session.findUnique({ where: { refreshToken: tokenHash }, include: { user: true, tenant: true } });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new AuthError('INVALID_TOKEN', 401, 'Invalid or expired refresh token');
    }

    // check if token was revoked in cache
    const revoked = await RedisSessionStore.isRefreshTokenRevoked(refreshToken);
    if (revoked) throw new AuthError('INVALID_TOKEN', 401, 'Refresh token has been revoked');

    // mark old session revoked (rotation)
    await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date(), revokedReason: 'rotated' } });
    await RedisSessionStore.revokeRefreshToken(refreshToken, parseDurationToSeconds(config.REFRESH_TOKEN_EXPIRES_IN));

    const rolesAndPermissions = await this.getUserRolesAndPermissions(session.userId, session.tenantId);
    const tokenPair = await this.issueTokenPair(app, {
      userId: session.userId,
      tenantId: session.tenantId,
      email: session.user.email,
      roles: rolesAndPermissions.roles,
      permissions: rolesAndPermissions.permissions,
      refreshTokenFamily: session.refreshTokenFamily,
      rotatedFromSessionId: session.id,
      metadata,
    });

    await AuditService.record({
      tenantId: session.tenantId,
      userId: session.userId,
      action: 'session.refresh',
      resource: 'session',
      resourceId: tokenPair.sessionId,
      metadata,
    });

    return tokenPair;
  }

  static async logout(sessionId: string | undefined, refreshToken?: string, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const where: Record<string, string> | null = refreshToken ? { refreshToken: JwtService.hashToken(refreshToken) } : sessionId ? { id: sessionId } : null;

    if (!where) {
      return;
    }

    const session = await prisma.session.findFirst({ where: where as any, include: { user: true } });
    if (!session || session.revokedAt) {
      return;
    }

    await prisma.session.update({ where: { id: session.id }, data: { revokedAt: new Date(), revokedReason: 'logout' } });
    if (refreshToken) await RedisSessionStore.revokeRefreshToken(refreshToken, parseDurationToSeconds(config.REFRESH_TOKEN_EXPIRES_IN));
    await AuditService.record({
      tenantId: session.tenantId,
      userId: session.userId,
      action: 'session.logout',
      resource: 'session',
      resourceId: session.id,
      metadata,
    });
  }

  static async requestPasswordReset(email: string, tenantSlug?: string, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      return { issued: false };
    }

    const membership = await this.resolveMembership(user.id, tenantSlug);
    const token = createOpaqueToken();
    await prisma.passwordReset.create({
      data: {
        tenantId: membership.tenantId,
        userId: user.id,
        token: hashToken(token),
        expiresAt: addSeconds(parseDurationToSeconds(config.PASSWORD_RESET_EXPIRES_IN)),
      },
    });
    await AuditService.record({
      tenantId: membership.tenantId,
      userId: user.id,
      action: 'password_reset.requested',
      resource: 'user',
      resourceId: user.id,
      metadata,
    });
    return { issued: true, token };
  }

  static async resetPassword(token: string, newPassword: string, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const reset = await prisma.passwordReset.findUnique({ where: { token: hashToken(token) } });
    if (!reset || reset.usedAt || reset.expiresAt < new Date()) {
      throw new AuthError('INVALID_TOKEN', 400, 'Invalid or expired password reset token');
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: reset.userId },
        data: {
          passwordHash: await PasswordService.hash(newPassword),
          failedLoginAttempts: 0,
          accountLockedUntil: null,
          accountLockReason: null,
        },
      }),
      prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } }),
      prisma.session.updateMany({
        where: { userId: reset.userId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: 'password_reset' },
      }),
    ]);
    await AuditService.record({
      tenantId: reset.tenantId,
      userId: reset.userId,
      action: 'password_reset.completed',
      resource: 'user',
      resourceId: reset.userId,
      metadata,
    });
  }

  static async verifyEmail(token: string, metadata: RequestMetadata = {}) {
    const prisma = getPrismaClient();
    const verification = await prisma.emailVerification.findUnique({ where: { token: hashToken(token) } });
    if (!verification || verification.verifiedAt || verification.expiresAt < new Date()) {
      throw new AuthError('INVALID_TOKEN', 400, 'Invalid or expired email verification token');
    }

    const user = await prisma.user.update({
      where: { id: verification.userId },
      data: { emailVerified: true, emailVerifiedAt: new Date(), status: 'active' },
    });
    await prisma.emailVerification.update({
      where: { id: verification.id },
      data: { verifiedAt: new Date() },
    });
    await AuditService.record({
      tenantId: verification.tenantId,
      userId: verification.userId,
      action: 'email.verified',
      resource: 'user',
      resourceId: verification.userId,
      metadata,
    });
    return this.serializeUser(user);
  }

  static async issueForUser(
    app: FastifyInstance,
    input: { tenantId: string; userId: string; deviceFingerprint?: string; metadata?: RequestMetadata }
  ) {
    const prisma = getPrismaClient();
    const user = await prisma.user.findUnique({ where: { id: input.userId } });
    if (!user || user.status !== 'active') throw new AuthError('USER_NOT_FOUND', 404, 'Active user not found');

    const membership = await prisma.tenantMembership.findFirst({
      where: { tenantId: input.tenantId, userId: input.userId, status: 'active' },
      include: { tenant: true },
    });
    if (!membership) throw new AuthError('TENANT_NOT_FOUND', 404, 'No active tenant membership found');

    const rolesAndPermissions = await this.getUserRolesAndPermissions(input.userId, input.tenantId);
    const device = await DeviceService.upsertDevice({
      tenantId: input.tenantId,
      userId: input.userId,
      fingerprint: input.deviceFingerprint,
      metadata: input.metadata,
    });
    const tokenPair = await this.issueTokenPair(app, {
      userId: input.userId,
      tenantId: input.tenantId,
      email: user.email,
      roles: rolesAndPermissions.roles,
      permissions: rolesAndPermissions.permissions,
      deviceId: device.id,
      metadata: input.metadata,
    });
    return { ...tokenPair, user: this.serializeUser(user), tenant: membership.tenant };
  }

  static async getUserRolesAndPermissions(userId: string, tenantId: string): Promise<{ roles: string[]; permissions: string[] }> {
    const cached = await RedisSessionStore.getCachedPermissions(tenantId, userId);
    if (cached) {
      if (Array.isArray(cached)) return { roles: [], permissions: cached as string[] };
      return cached as { roles: string[]; permissions: string[] };
    }

    const prisma = getPrismaClient();
    const memberships = await prisma.tenantMembership.findMany({
      where: { userId, tenantId, status: 'active' },
      include: { role: { include: { permissions: { include: { permission: true } } } } },
    });

    const roles = memberships.map((membership: any) => membership.role.name);
    const permissions = Array.from(
      new Set<string>(
        memberships.flatMap((membership: any) =>
          membership.role.permissions.map((rp: any) => `${rp.permission.resource}:${rp.permission.action}`)
        )
      )
    );

    await RedisSessionStore.cachePermissions(tenantId, userId, { roles, permissions });
    return { roles, permissions };
  }

  private static async issueTokenPair(
    app: FastifyInstance,
    input: {
      userId: string;
      tenantId: string;
      email: string;
      roles: string[];
      permissions: string[];
      refreshTokenFamily?: string;
      rotatedFromSessionId?: string;
      deviceId?: string;
      mfaVerifiedAt?: Date;
      metadata?: RequestMetadata;
    }
  ) {
    const prisma = getPrismaClient();
    const { token: refreshToken, hash: refreshHash, expiresIn: refreshTtl } = JwtService.createRefreshToken();
    const session = await prisma.session.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        refreshToken: refreshHash,
        refreshTokenFamily: input.refreshTokenFamily || randomUUID(),
        rotatedFromSessionId: input.rotatedFromSessionId,
        deviceId: input.deviceId,
        mfaVerifiedAt: input.mfaVerifiedAt,
        userAgent: input.metadata?.userAgent,
        ipAddress: input.metadata?.ipAddress,
        expiresAt: addSeconds(refreshTtl),
      },
    });

    await RedisSessionStore.cachePermissions(input.tenantId, input.userId, { roles: input.roles, permissions: input.permissions });

    const { token: accessToken } = JwtService.signAccessToken(
      buildAccessTokenClaims({
        userId: input.userId,
        tenantId: input.tenantId,
        email: input.email,
        roles: input.roles,
        permissions: input.permissions,
        sessionId: session.id,
      })
    );

    return {
      accessToken,
      refreshToken,
      sessionId: session.id,
      expiresIn: accessTokenTtlSeconds(),
    };
  }

  private static async resolveMembership(userId: string, tenantSlug?: string) {
    const prisma = getPrismaClient();
    const membership = await prisma.tenantMembership.findFirst({
      where: {
        userId,
        status: 'active',
        ...(tenantSlug ? { tenant: { slug: tenantSlug } } : {}),
      },
      include: { tenant: true },
    });

    if (!membership || membership.tenant.status !== 'active') {
      throw new AuthError('TENANT_NOT_FOUND', 404, 'No active tenant membership found');
    }

    return membership;
  }

  private static async recordFailedLoginAttempt(userId: string) {
    const prisma = getPrismaClient();
    const user = await prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: { increment: 1 } },
    });

    if (user.failedLoginAttempts >= config.ACCOUNT_LOCKOUT_ATTEMPTS) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          accountLockedUntil: addMinutes(config.ACCOUNT_LOCKOUT_DURATION_MINUTES),
          accountLockReason: 'failed_login_attempts',
        },
      });
    }
  }

  private static serializeUser(user: { id: string; email: string; firstName: string | null; lastName: string | null; avatar: string | null; emailVerified: boolean }) {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName ?? undefined,
      lastName: user.lastName ?? undefined,
      avatar: user.avatar ?? undefined,
      emailVerified: user.emailVerified,
    };
  }

  private static async ensureRolePack(tenantId: string, tx: any = getPrismaClient()) {
    const permissionInputs = [
      ['user', 'read'],
      ['user', 'write'],
      ['role', 'read'],
      ['role', 'write'],
      ['tenant', 'read'],
      ['identity', 'read'],
      ['identity', 'write'],
      ['scim', 'read'],
      ['scim', 'write'],
      ['audit', 'read'],
      ['workflow', 'read'],
      ['workflow', 'write'],
    ];

    const permissions = [];
    for (const [resource, action] of permissionInputs) {
      permissions.push(
        await tx.permission.upsert({
          where: { tenantId_resource_action: { tenantId, resource, action } },
          update: {},
          create: { tenantId, resource, action, isSystem: true, description: `${action} ${resource}` },
        })
      );
    }

    const admin = await tx.role.upsert({
      where: { tenantId_name: { tenantId, name: 'Admin' } },
      update: {},
      create: { tenantId, name: 'Admin', description: 'Tenant administrator', isSystem: true },
    });

    for (const permission of permissions) {
      await tx.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: admin.id, permissionId: permission.id } },
        update: {},
        create: { roleId: admin.id, permissionId: permission.id },
      });
    }

    return admin;
  }

  private static async enforceTenantSignupPolicy(tenantId: string, email: string, tx: any = getPrismaClient()) {
    const policy = await tx.tenantIdentityPolicy.findUnique({ where: { tenantId } });
    if (!policy?.allowedEmailDomains?.length) return;

    const domain = email.split('@')[1]?.toLowerCase();
    const allowed = policy.allowedEmailDomains.map((value: string) => value.toLowerCase());
    if (!domain || !allowed.includes(domain)) {
      throw new AuthError('PERMISSION_DENIED', 403, 'Email domain is not allowed for this tenant');
    }
  }
}
