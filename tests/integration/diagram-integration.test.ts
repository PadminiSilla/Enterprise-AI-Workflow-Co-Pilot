import { describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { registerTenantUser, serviceUrls, tenantHeaders, waitForServices } from './utils';

const password = 'StrongTestPassword123!';

describe('diagram service integration', () => {
  it('runs tenant-scoped diagram workflows and exports diagram artifacts', async () => {
    await waitForServices();

    const tenantId = `tenant-${randomUUID()}`;
    const email = `diagram-${randomUUID()}@example.com`;
    const user = await registerTenantUser({ email, password, tenantId, roles: ['workflow_owner'] });

    const headers = tenantHeaders(tenantId, user.id, ['workflow-owner']);
    const createResponse = await fetch(`${serviceUrls.diagram}/api/v1/diagrams`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ prompt: 'Create a simple diagram of a data flow.', title: 'Data Flow', diagramType: 'architecture' })
    });
    expect(createResponse.status).toBe(201);
    const diagram = await createResponse.json();
    expect(diagram).toHaveProperty('id');
    expect(diagram.tenantId).toBeUndefined();

    const fetchResponse = await fetch(`${serviceUrls.diagram}/api/v1/diagrams/${diagram.id}`, {
      method: 'GET',
      headers
    });
    expect(fetchResponse.status).toBe(200);
    const fetched = await fetchResponse.json();
    expect(fetched.id).toBe(diagram.id);

    const exportResponse = await fetch(`${serviceUrls.diagram}/api/v1/diagrams/${diagram.id}/export`, {
      method: 'GET',
      headers
    });
    expect(exportResponse.status).toBe(200);
    const exported = await exportResponse.json();
    expect(exported.id).toBe(diagram.id);

    const mermaidResponse = await fetch(`${serviceUrls.diagram}/api/v1/diagrams/convert-mermaid`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mermaid: 'graph TD; A-->B; B-->C;' })
    });
    expect(mermaidResponse.status).toBe(200);
    const mermaidPayload = await mermaidResponse.json();
    expect(mermaidPayload.scene).toBeDefined();

    const otherHeaders = tenantHeaders(`tenant-${randomUUID()}`, `user-${randomUUID()}`, ['viewer']);
    const unauthorizedResponse = await fetch(`${serviceUrls.diagram}/api/v1/diagrams/${diagram.id}`, {
      method: 'GET',
      headers: otherHeaders
    });
    expect([403, 404]).toContain(unauthorizedResponse.status);

    const metricsResponse = await fetch(`${serviceUrls.diagram}/metrics`, { method: 'GET' });
    expect(metricsResponse.ok).toBe(true);
    const metricsText = await metricsResponse.text();
    expect(metricsText).toContain('diagram_agent_created_total');
  });
});
