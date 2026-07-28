import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { collectSseEvents } from '../harness/sse';
import { harness } from './setup';

describe('copilot interactions and streaming AI responses', () => {
  it('streams context, token chunks, and terminal trace metadata', async () => {
    const events = await collectSseEvents(
      harness.url('bff', '/stream/copilot'),
      {
        headers: harness.headers(tenantAlpha),
        body: { mode: 'assist', prompt: 'Validate renewal workflow execution' }
      },
      15000
    );

    expect(events.map((event) => event.event)).toEqual(['context', 'chunk', 'chunk', 'done']);
    expect(events[0].data).toMatchObject({ tenantId: tenantAlpha.tenantId, memoryHits: expect.any(Number) });
    expect(events.at(-1)?.data.trace).toMatchObject({ traceId: expect.any(String) });
  });
});
