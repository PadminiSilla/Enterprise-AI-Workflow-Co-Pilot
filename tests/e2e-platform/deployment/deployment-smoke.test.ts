import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { harness } from '../suites/setup';

describe('deployment smoke and autoscaling validation', () => {
  it('verifies core health endpoints and autoscaling readiness', async () => {
    await harness.waitForHealth();

    const autoscaling = await harness.request<any>({
      service: 'apiGateway',
      path: '/autoscaling/status',
      tenant: tenantAlpha
    });

    expect(autoscaling.status).toBe(200);
    expect(autoscaling.body.readyReplicas).toBe(autoscaling.body.desiredReplicas);
    expect(autoscaling.body.p95LatencyMs).toBeLessThan(500);
  });
});
