import crypto from 'node:crypto';
import { getPrismaClient } from '../utils/db';
import type { RequestMetadata } from '../types';

export class DeviceService {
  static fingerprint(input: { provided?: string; userAgent?: string; ipAddress?: string }) {
    if (input.provided) return input.provided;
    return crypto.createHash('sha256').update(`${input.userAgent ?? 'unknown'}:${input.ipAddress ?? 'unknown'}`).digest('hex');
  }

  static async upsertDevice(input: { tenantId: string; userId: string; fingerprint?: string; metadata?: RequestMetadata }) {
    const prisma = getPrismaClient();
    const fingerprint = this.fingerprint({
      provided: input.fingerprint,
      userAgent: input.metadata?.userAgent,
      ipAddress: input.metadata?.ipAddress,
    });

    return prisma.device.upsert({
      where: {
        tenantId_userId_fingerprint: {
          tenantId: input.tenantId,
          userId: input.userId,
          fingerprint,
        },
      },
      update: {
        userAgent: input.metadata?.userAgent,
        ipAddress: input.metadata?.ipAddress,
        lastSeenAt: new Date(),
      },
      create: {
        tenantId: input.tenantId,
        userId: input.userId,
        fingerprint,
        displayName: input.metadata?.userAgent?.slice(0, 120),
        userAgent: input.metadata?.userAgent,
        ipAddress: input.metadata?.ipAddress,
      },
    });
  }

  static async listForUser(tenantId: string, userId: string) {
    return getPrismaClient().device.findMany({
      where: { tenantId, userId, revokedAt: null },
      orderBy: { lastSeenAt: 'desc' },
      select: {
        id: true,
        displayName: true,
        fingerprint: true,
        userAgent: true,
        ipAddress: true,
        firstSeenAt: true,
        lastSeenAt: true,
        trustedAt: true,
      },
    });
  }
}
