import crypto from 'node:crypto';
import { config } from '../config';
import { AuthError, type RequestMetadata } from '../types';
import { getPrismaClient } from '../utils/db';
import { generateTotpSecret, totpUri, verifyTotp } from './totp';
import { AuditService } from '../services/AuditService';

export class MfaService {
  static async setupTotp(input: { tenantId: string; userId: string; email: string; label?: string; metadata?: RequestMetadata }) {
    const secret = generateTotpSecret();
    const factor = await getPrismaClient().mfaFactor.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        label: input.label ?? 'Authenticator app',
        secret,
        backupCodes: this.createBackupCodes(),
      },
    });

    await AuditService.record({
      tenantId: input.tenantId,
      userId: input.userId,
      action: 'mfa.factor_created',
      resource: 'mfa_factor',
      resourceId: factor.id,
      metadata: input.metadata,
    });

    return {
      factorId: factor.id,
      secret,
      otpauthUrl: totpUri({ issuer: config.JWT_ISSUER, accountName: input.email, secret }),
      backupCodes: factor.backupCodes,
    };
  }

  static async activateTotp(input: { tenantId: string; userId: string; factorId: string; code: string; metadata?: RequestMetadata }) {
    const prisma = getPrismaClient();
    const factor = await prisma.mfaFactor.findFirst({
      where: { id: input.factorId, tenantId: input.tenantId, userId: input.userId, type: 'totp', status: { in: ['pending', 'active'] } },
    });
    if (!factor || !verifyTotp(factor.secret, input.code)) {
      throw new AuthError('MFA_INVALID', 401, 'Invalid MFA code');
    }

    const updated = await prisma.mfaFactor.update({
      where: { id: factor.id },
      data: { status: 'active', verifiedAt: factor.verifiedAt ?? new Date(), lastUsedAt: new Date() },
    });
    await AuditService.record({
      tenantId: input.tenantId,
      userId: input.userId,
      action: 'mfa.verified',
      resource: 'mfa_factor',
      resourceId: factor.id,
      metadata: input.metadata,
    });
    return updated;
  }

  static async assertLoginMfa(input: { tenantId: string; userId: string; code?: string; metadata?: RequestMetadata }) {
    const factor = await getPrismaClient().mfaFactor.findFirst({
      where: { tenantId: input.tenantId, userId: input.userId, type: 'totp', status: 'active' },
      orderBy: { createdAt: 'asc' },
    });
    if (!factor) return false;
    if (!input.code) throw new AuthError('MFA_REQUIRED', 401, 'MFA code required');
    if (!verifyTotp(factor.secret, input.code)) throw new AuthError('MFA_INVALID', 401, 'Invalid MFA code');

    await getPrismaClient().mfaFactor.update({ where: { id: factor.id }, data: { lastUsedAt: new Date() } });
    await AuditService.record({
      tenantId: input.tenantId,
      userId: input.userId,
      action: 'mfa.login_verified',
      resource: 'mfa_factor',
      resourceId: factor.id,
      metadata: input.metadata,
    });
    return true;
  }

  private static createBackupCodes() {
    return Array.from({ length: 10 }, () => crypto.randomBytes(5).toString('hex'));
  }
}
