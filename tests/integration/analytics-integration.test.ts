import { describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { registerTenantUser, serviceUrls, tenantHeaders, waitForServices } from './utils';

const password = 'StrongTestPassword123!';

describe('analytics integration', () => {
  it('validates tenant-scoped dashboard and KPI access', async () => {
    await waitForServices();

    const tenantId = `tenant-${randomUUID()}`;
    const email = `analytics-${randomUUID()}@example.com`;
    const user = await registerTenantUser({ email, password, tenantId, roles: ['workflow_owner'] });

    const dashboardHeaders = tenantHeaders(tenantId, user.id, ['viewer']);
    const dashboardsResponse = await fetch(`${serviceUrls.analytics}/api/v1/analytics/dashboards`, {
      method: 'GET',
      headers: dashboardHeaders
    });
    expect(dashboardsResponse.status).toBe(200);
    const dashboards = await dashboardsResponse.json();
    expect(dashboards).toHaveProperty('dashboards');

    const kpiHeaders = tenantHeaders(tenantId, user.id, ['analyst']);
    const kpisResponse = await fetch(`${serviceUrls.analytics}/api/v1/analytics/kpis`, {
      method: 'GET',
      headers: kpiHeaders
    });
    expect(kpisResponse.status).toBe(200);
    const kpis = await kpisResponse.json();
    expect(kpis).toHaveProperty('kpis');

    const badHeaders = tenantHeaders(tenantId, user.id, ['workflow-owner']);
    const unauthorizedResponse = await fetch(`${serviceUrls.analytics}/api/v1/analytics/dashboards`, {
      method: 'GET',
      headers: badHeaders
    });
    expect(unauthorizedResponse.status).toBe(403);
  });
});
