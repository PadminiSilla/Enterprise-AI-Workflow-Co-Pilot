import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { expectTenantEnvelope, expectTrace } from '../harness/assertions';
import { harness } from './setup';

describe('AI memory retrieval', () => {
  it('returns ranked tenant-scoped memory hits for copilot grounding', async () => {
    const result = await harness.request<any>({
      service: 'memory',
      path: '/memory/query',
      method: 'POST',
      tenant: tenantAlpha,
      body: { query: 'renewal risk', topK: 2 }
    });

    expect(result.status).toBe(200);
    expectTenantEnvelope(result.body, tenantAlpha.tenantId);
    expect(result.body.results).toHaveLength(2);
    expect(result.body.results[0].score).toBeGreaterThan(result.body.results[1].score);
    expectTrace(result.body);
  });
});
