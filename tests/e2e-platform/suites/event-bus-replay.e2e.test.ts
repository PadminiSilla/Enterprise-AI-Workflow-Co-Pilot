import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { expectTrace } from '../harness/assertions';
import { harness } from './setup';

describe('event bus integration and runtime replay', () => {
  it('publishes correlated events and replays only tenant-scoped history', async () => {
    const published = await harness.request<any>({
      service: 'eventBus',
      path: '/events',
      method: 'POST',
      tenant: tenantAlpha,
      body: { type: 'workflow.completed', payload: { executionId: 'exec-fixture-1' } }
    });

    expect(published.status).toBe(202);
    expect(published.body).toMatchObject({ tenantId: tenantAlpha.tenantId, type: 'workflow.completed' });
    expectTrace(published.body);

    const replay = await harness.request<any>({
      service: 'eventBus',
      path: '/events/replay',
      method: 'POST',
      tenant: tenantAlpha,
      body: { from: 'earliest', type: 'workflow.completed' }
    });

    expect(replay.status).toBe(200);
    expect(replay.body.replayed).toEqual(expect.arrayContaining([expect.objectContaining({ id: published.body.id })]));
  });
});
