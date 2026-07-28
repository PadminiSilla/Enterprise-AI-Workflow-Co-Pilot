import { expect } from 'vitest';

export function expectTenantEnvelope(body: any, tenantId: string) {
  expect(body).toMatchObject({
    tenantId,
    correlationId: expect.any(String)
  });
}

export function expectTrace(body: any) {
  expect(body.trace).toMatchObject({
    traceId: expect.any(String),
    spanId: expect.any(String),
    service: expect.any(String)
  });
}

export function expectWorkflowCompleted(body: any) {
  expect(body).toMatchObject({
    status: 'completed',
    executionId: expect.any(String)
  });
  expect(body.steps.length).toBeGreaterThan(0);
}

export function expectNoTenantLeak(source: any, forbiddenTenantId: string) {
  expect(JSON.stringify(source)).not.toContain(forbiddenTenantId);
}

export function expectRetryTelemetry(body: any) {
  expect(body.retries).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        attempt: expect.any(Number),
        result: expect.stringMatching(/retried|recovered|failed-over/)
      })
    ])
  );
}
