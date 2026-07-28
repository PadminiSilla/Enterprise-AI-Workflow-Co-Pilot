import { describe, expect, it } from 'vitest';
import workflow from '../fixtures/workflows/enterprise-orchestration.workflow.json';
import { expectTenantEnvelope, expectTrace, expectWorkflowCompleted } from '../harness/assertions';
import { tenantAlpha } from '../fixtures/tenants';
import { harness } from './setup';

describe('workflow execution', () => {
  it('executes a distributed workflow and preserves tenant trace context', async () => {
    const result = await harness.request<any>({
      service: 'workflowRuntime',
      path: '/workflows/execute',
      method: 'POST',
      tenant: tenantAlpha,
      body: workflow
    });

    expect(result.status).toBe(200);
    expectTenantEnvelope(result.body, tenantAlpha.tenantId);
    expectWorkflowCompleted(result.body);
    expectTrace(result.body);
  });
});
