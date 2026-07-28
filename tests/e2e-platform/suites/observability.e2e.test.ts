import { describe, expect, it } from 'vitest';
import { tenantAlpha } from '../fixtures/tenants';
import { harness } from './setup';

describe('observability assertions and distributed traces', () => {
  it('validates required trace spans and exposes Prometheus metrics', async () => {
    const traceValidation = await harness.request<any>({
      service: 'observability',
      path: '/traces/validate',
      method: 'POST',
      tenant: tenantAlpha,
      body: {
        requiredSpans: ['workflow-runtime', 'event-bus', 'memory', 'copilot-runtime'],
        requiredAttributes: ['tenant.id', 'workflow.id', 'execution.id']
      }
    });

    expect(traceValidation.status).toBe(200);
    expect(traceValidation.body.valid).toBe(true);
    expect(traceValidation.body.missingSpans).toEqual([]);

    const metrics = await fetch(harness.url('observability', '/metrics')).then((response) => response.text());
    expect(metrics).toContain('workflow_execution_total');
    expect(metrics).toContain('orchestration_bff_stream_chunks_total');
  });
});
