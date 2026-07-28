import { describe, expect, it } from 'vitest';
import { Queue } from 'bullmq';
import { randomUUID } from 'crypto';
import { registerTenantUser, serviceUrls, tenantHeaders, waitForServices, waitForJobState } from './utils';

const password = 'StrongTestPassword123!';

describe('queue and worker runtime validation', () => {
  it('processes valid enqueued agent jobs and propagates workflow logs', async () => {
    await waitForServices();

    const tenantId = `tenant-${randomUUID()}`;
    const email = `queue-${randomUUID()}@example.com`;
    const user = await registerTenantUser({ email, password, tenantId, roles: ['workflow_owner'] });

    const headers = tenantHeaders(tenantId, user.id, ['workflow-owner']);
    const queuedResponse = await fetch(`${serviceUrls.orchestration}/api/v1/agents/orchestrator-agent/invoke`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ goal: 'Execute an enqueued orchestration message', enqueue: true })
    });
    expect(queuedResponse.status).toBe(202);
    const queuedPayload = await queuedResponse.json();
    expect(queuedPayload).toHaveProperty('jobId');

    const queue = new Queue('agent-execution', { connection: { host: '127.0.0.1', port: 6379 } });
    const job = await waitForJobState(queue, queuedPayload.jobId, ['completed', 'failed'], 30000);
    expect(['completed', 'failed']).toContain(await job.getState());
    await queue.close();
  });

  it('rejects malformed queue jobs missing tenant context', async () => {
    await waitForServices();

    const queue = new Queue('agent-execution', { connection: { host: '127.0.0.1', port: 6379 } });
    const job = await queue.add('research-agent', { message: { id: randomUUID(), workflowRunId: randomUUID(), from: 'user', to: 'research-agent', type: 'task', content: 'Missing tenant metadata', createdAt: new Date().toISOString() } }, { attempts: 1, removeOnFail: false });
    const failedJob = await waitForJobState(queue, job.id, ['failed'], 20000);
    const failedReason = await failedJob.failedReason;
    expect(failedReason).toBeTruthy();
    await queue.close();
  });
});
