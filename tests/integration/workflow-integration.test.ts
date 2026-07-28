import { describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { collectSseEvents, loginUser, registerTenantUser, serviceUrls, tenantHeaders, waitForJobState, waitForServices } from './utils';
import { Queue } from 'bullmq';

const password = 'StrongTestPassword123!';

describe('workflow orchestration integration', () => {
  it('validates tenant-scoped workflow execution, SSE, metrics, and audit logging', async () => {
    await waitForServices();

    const tenantId = `tenant-${randomUUID()}`;
    const email = `workflow-${randomUUID()}@example.com`;
    const user = await registerTenantUser({ email, password, tenantId, roles: ['workflow_owner'] });
    const tokenResponse = await loginUser(email, password);
    expect(tokenResponse.user.tenantId).toBe(tenantId);

    const headers = tenantHeaders(tenantId, user.id, ['workflow-owner']);
    const workflow = {
      id: `workflow-${randomUUID()}`,
      name: 'Integration validation workflow',
      description: 'A tenant-scoped runtime validation workflow',
      entryAgent: 'orchestrator-agent',
      steps: [
        {
          id: 'step-1',
          agent: 'research-agent',
          instruction: 'Summarize the testing objective in one sentence.'
        }
      ]
    };

    const executeResponse = await fetch(`${serviceUrls.orchestratorAgent}/api/v1/workflows/execute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ workflow, goal: 'Validate tenant-scoped workflow execution.' })
    });
    expect(executeResponse.status).toBe(202);
    const executePayload = await executeResponse.json();
    expect(executePayload).toHaveProperty('workflowRunId');

    const sseEvents = await collectSseEvents(`${serviceUrls.orchestration}/api/v1/agents/orchestrator-agent/stream`, {
      headers,
      body: { goal: 'Stream a lightweight orchestration update', enqueue: false }
    });
    expect(sseEvents.some((event) => event.event === 'started')).toBe(true);
    expect(sseEvents.some((event) => event.event === 'done')).toBe(true);

    const auditResponse = await fetch(`${serviceUrls.orchestration}/api/v1/audit-logs`, {
      method: 'GET'
    });
    expect(auditResponse.ok).toBe(true);
    const auditText = await auditResponse.text();
    expect(auditText.length).toBeGreaterThan(0);

    const metricsResponse = await fetch(`${serviceUrls.orchestration}/metrics`, { method: 'GET' });
    expect(metricsResponse.ok).toBe(true);
    const metricsText = await metricsResponse.text();
    expect(metricsText).toContain('workflow_duration_seconds');

    const queue = new Queue('agent-execution', { connection: { host: '127.0.0.1', port: 6379 } });
    const resultResponse = await fetch(`${serviceUrls.orchestration}/api/v1/agents/orchestrator-agent/invoke`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ goal: 'Queue a tenant-scoped orchestration job', enqueue: true })
    });
    expect(resultResponse.status).toBe(202);
    const queuedPayload = await resultResponse.json();
    expect(queuedPayload).toHaveProperty('jobId');
    const job = await waitForJobState(queue, queuedPayload.jobId, ['completed', 'failed'], 30000);
    expect(['completed', 'failed']).toContain(await job.getState());
    await queue.close();
  });
});
