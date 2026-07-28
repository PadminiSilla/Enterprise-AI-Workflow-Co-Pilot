import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { connectWebSocket, sendJson } from '../harness/websocket';
import { harness } from './setup';

describe('collaboration synchronization', () => {
  it('broadcasts workspace mutations across realtime websocket peers', async () => {
    const wsUrl = harness.url('bff', '/realtime/ws').replace('http://', 'ws://').replace('https://', 'wss://');
    const first = connectWebSocket(wsUrl, harness.headers(tenantAlpha));
    const second = connectWebSocket(wsUrl, harness.headers(tenantAlpha));

    await Promise.all([first.waitOpen(), second.waitOpen()]);
    const remoteMutation = second.waitFor((message) => message.type === 'cursor.moved');
    sendJson(first.socket, { type: 'cursor.moved', payload: { x: 100, y: 220 } });

    const message = await remoteMutation;
    expect(message).toMatchObject({
      type: 'cursor.moved',
      tenantId: tenantAlpha.tenantId,
      workspaceId: tenantAlpha.workspaceId,
      payload: { x: 100, y: 220 }
    });

    first.close();
    second.close();
  });
});
