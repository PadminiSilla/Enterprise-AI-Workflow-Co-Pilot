import crypto from 'node:crypto';
import { AuthError, type RequestMetadata } from '../types';
import { getPrismaClient } from '../utils/db';
import { AuditService } from '../services/AuditService';

export class ScimService {
  static async createToken(input: { tenantId: string; label: string; expiresAt?: string; metadata?: RequestMetadata; actorUserId?: string }) {
    const token = `scim_${crypto.randomBytes(32).toString('hex')}`;
    const record = await getPrismaClient().scimToken.create({
      data: {
        tenantId: input.tenantId,
        label: input.label,
        tokenHash: this.hash(token),
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined,
      },
    });
    await AuditService.record({
      tenantId: input.tenantId,
      userId: input.actorUserId,
      action: 'scim.token_created',
      resource: 'scim_token',
      resourceId: record.id,
      metadata: input.metadata,
    });
    return { id: record.id, token, label: record.label, expiresAt: record.expiresAt };
  }

  static async authenticate(authorization?: string) {
    const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) throw new AuthError('INVALID_TOKEN', 401, 'SCIM bearer token required');
    const record = await getPrismaClient().scimToken.findUnique({ where: { tokenHash: this.hash(token) } });
    if (!record || record.revokedAt || (record.expiresAt && record.expiresAt < new Date())) {
      throw new AuthError('INVALID_TOKEN', 401, 'Invalid SCIM token');
    }
    await getPrismaClient().scimToken.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } });
    return record;
  }

  static async listUsers(tenantId: string) {
    const users = await getPrismaClient().user.findMany({
      where: { tenantMemberships: { some: { tenantId, status: 'active' } } },
      orderBy: { email: 'asc' },
    });
    return {
      schemas: ['urn:ietf:params:scim:api:messages:2.0:ListResponse'],
      totalResults: users.length,
      Resources: users.map((user: any) => this.toScimUser(user)),
      startIndex: 1,
      itemsPerPage: users.length,
    };
  }

  static async getUser(tenantId: string, userId: string) {
    const user = await getPrismaClient().user.findFirst({
      where: { id: userId, tenantMemberships: { some: { tenantId } } },
    });
    if (!user) throw new AuthError('USER_NOT_FOUND', 404, 'SCIM user not found');
    return this.toScimUser(user);
  }

  static async upsertUser(tenantId: string, payload: any) {
    const email = String(payload.userName ?? payload.email ?? '').toLowerCase();
    if (!email) throw new AuthError('INVALID_REQUEST', 400, 'SCIM userName is required');
    const prisma = getPrismaClient();
    const role = await prisma.role.findFirst({ where: { tenantId, name: 'Admin' } });
    if (!role) throw new AuthError('INVALID_REQUEST', 400, 'Tenant role pack is not initialized');

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        firstName: payload.name?.givenName,
        lastName: payload.name?.familyName,
        status: payload.active === false ? 'suspended' : 'active',
        scimExternalId: payload.externalId,
      },
      create: {
        email,
        firstName: payload.name?.givenName,
        lastName: payload.name?.familyName,
        status: payload.active === false ? 'suspended' : 'active',
        emailVerified: true,
        emailVerifiedAt: new Date(),
        scimExternalId: payload.externalId,
      },
    });
    await prisma.tenantMembership.upsert({
      where: { tenantId_userId: { tenantId, userId: user.id } },
      update: { status: user.status === 'active' ? 'active' : 'revoked' },
      create: { tenantId, userId: user.id, roleId: role.id, status: 'active', acceptedAt: new Date() },
    });
    return this.toScimUser(user);
  }

  static async deleteUser(tenantId: string, userId: string) {
    await getPrismaClient().tenantMembership.updateMany({
      where: { tenantId, userId },
      data: { status: 'revoked', revokedAt: new Date() },
    });
  }

  private static toScimUser(user: { id: string; email: string; firstName: string | null; lastName: string | null; status: string; scimExternalId: string | null }) {
    return {
      schemas: ['urn:ietf:params:scim:schemas:core:2.0:User'],
      id: user.id,
      externalId: user.scimExternalId ?? undefined,
      userName: user.email,
      name: { givenName: user.firstName ?? undefined, familyName: user.lastName ?? undefined },
      active: user.status === 'active',
      emails: [{ value: user.email, primary: true }],
    };
  }

  private static hash(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }
}
