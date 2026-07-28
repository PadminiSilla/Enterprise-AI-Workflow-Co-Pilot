import { describe, expect, it } from 'vitest';
import { tenantAlpha, tenantBeta } from '../fixtures/tenants';
import { expectNoTenantLeak } from '../harness/assertions';
import { harness } from './setup';

describe('RBAC authorization and tenant isolation', () => {
  it('allows privileged workflow execution and rejects viewer mutation', async () => {
    const allowed = await harness.request<any>({
      service: 'authorization',
      path: '/authorization/check',
      method: 'POST',
      tenant: tenantAlpha,
      body: { action: 'workflow.execute', resource: 'workflow' }
    });

    expect(allowed.status).toBe(200);
    expect(allowed.body.allowed).toBe(true);

    const denied = await harness.request<any>({
      service: 'authorization',
      path: '/authorization/check',
      method: 'POST',
      tenant: tenantBeta,
      body: { action: 'workflow.execute', resource: 'workflow' }
    });

    expect(denied.status).toBe(403);
    expect(denied.body.allowed).toBe(false);
    expectNoTenantLeak(denied.body, tenantAlpha.tenantId);
  });
});
