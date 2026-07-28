import { describe, expect, it } from 'vitest';
import {
  assertJobAuth,
  assertResourceTenant,
  assertRoles,
  contextFromRequest,
  requireTenantInContext
} from '../auth/authorization';

describe('shared authorization helpers', () => {
  it('extracts request context from headers', () => {
    const req = {
      header: (name: string) => {
        const headers: Record<string, string> = {
          'x-tenant-id': 'tenant-123',
          'x-user-id': 'user-456',
          'x-user-roles': 'viewer,admin',
          'x-correlation-id': 'corr-789'
        };
        return headers[name.toLowerCase()];
      }
    } as any;

    const ctx = contextFromRequest(req);
    expect(ctx.tenantId).toBe('tenant-123');
    expect(ctx.ownerId).toBe('user-456');
    expect(ctx.userId).toBe('user-456');
    expect(ctx.roles).toEqual(['viewer', 'admin']);
    expect(ctx.correlationId).toBe('corr-789');
  });

  it('validates queue job auth context', () => {
    const job = { data: { tenantId: 'tenant-123', ownerId: 'user-456', roles: ['admin'], correlationId: 'corr-1' } };
    const ctx = assertJobAuth(job);
    expect(ctx.tenantId).toBe('tenant-123');
    expect(ctx.ownerId).toBe('user-456');
    expect(ctx.roles).toContain('admin');
  });

  it('rejects queue jobs missing auth context', () => {
    expect(() => assertJobAuth({ data: { ownerId: 'user-1', roles: ['admin'], correlationId: 'corr-2' } })).toThrow('invalid_job_auth_context');
    expect(() => assertJobAuth({ data: { tenantId: 'tenant-1', roles: ['admin'], correlationId: 'corr-2' } })).toThrow('invalid_job_auth_context');
  });

  it('enforces role membership', () => {
    const ctx = { roles: ['workflow-owner'] } as any;
    expect(() => assertRoles(ctx, ['workflow-owner', 'admin'])).not.toThrow();
    expect(() => assertRoles(ctx, ['admin'])).toThrow('insufficient_roles');
  });

  it('enforces tenant context presence', () => {
    expect(() => requireTenantInContext({} as any)).toThrow('missing_tenant');
  });

  it('asserts matched resource tenant', () => {
    expect(() => assertResourceTenant('tenant-123', { tenantId: 'tenant-123' } as any)).not.toThrow();
    expect(() => assertResourceTenant('tenant-123', { tenantId: 'tenant-456' } as any)).toThrow('tenant_mismatch');
  });
});
