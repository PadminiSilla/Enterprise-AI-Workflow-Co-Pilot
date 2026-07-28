import { getPrismaClient } from '../utils/db';
import logger from '../utils/logger';
import type { RequestMetadata } from '../types';

export class AuditService {
  static async record(input: {
    tenantId: string;
    userId?: string;
    action: string;
    resource?: string;
    resourceId?: string;
    status?: 'success' | 'failure';
    details?: Record<string, unknown>;
    metadata?: RequestMetadata;
  }) {
    const prisma = getPrismaClient();

    try {
      await (prisma.auditLog as any).create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          action: input.action,
          resource: input.resource,
          resourceId: input.resourceId,
          status: input.status ?? 'success',
          ipAddress: input.metadata?.ipAddress,
          userAgent: input.metadata?.userAgent,
          details: input.details ? JSON.stringify(input.details) : undefined,
        },
      });
    } catch (error) {
      logger.error({ error, audit: input }, 'Failed to write audit log');
    }
  }
}
