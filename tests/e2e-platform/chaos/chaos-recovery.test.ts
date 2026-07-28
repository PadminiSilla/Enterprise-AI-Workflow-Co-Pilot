import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { expectRetryTelemetry, expectTenantEnvelope, expectTrace } from '../harness/assertions';
import { harness } from '../suites/setup';

describe('failover, retry, and chaos recovery', () => {
  it('recovers from injected downstream failure with retry telemetry', async () => {
    const result = await harness.request<any>({
      service: 'workflowRuntime',
      path: '/resilience/failover',
      method: 'POST',
      tenant: tenantAlpha,
      body: { fault: 'event-bus-timeout', durationMs: 500 }
    });

    expect(result.status).toBe(200);
    expect(result.body.status).toBe('recovered');
    expectTenantEnvelope(result.body, tenantAlpha.tenantId);
    expectRetryTelemetry(result.body);
    expectTrace(result.body);
  });
});
