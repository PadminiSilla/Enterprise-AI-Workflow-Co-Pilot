import { describe, expect, it } from 'vitest';
import agentPackage from '../fixtures/marketplace/agent-package.json';
import { tenantAlpha } from '../fixtures/tenants';
import { expectTenantEnvelope, expectTrace } from '../harness/assertions';
import { harness } from './setup';

describe('marketplace publishing and import', () => {
  it('publishes and imports an enterprise agent package with traceability', async () => {
    const published = await harness.request<any>({
      service: 'marketplace',
      path: '/marketplace/packages',
      method: 'POST',
      tenant: tenantAlpha,
      body: agentPackage
    });

    expect(published.status).toBe(201);
    expect(published.body.status).toBe('published');
    expectTenantEnvelope(published.body, tenantAlpha.tenantId);
    expectTrace(published.body);

    const imported = await harness.request<any>({
      service: 'marketplace',
      path: '/marketplace/imports',
      method: 'POST',
      tenant: tenantAlpha,
      body: { packageId: published.body.packageId, version: agentPackage.version }
    });

    expect(imported.status).toBe(200);
    expect(imported.body.status).toBe('imported');
    expectTenantEnvelope(imported.body, tenantAlpha.tenantId);
  });
});
