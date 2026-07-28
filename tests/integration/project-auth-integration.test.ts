import { describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import { registerTenantUser, serviceUrls, tenantHeaders, waitForServices } from './utils';

const password = 'StrongTestPassword123!';

describe('project workflow integration', () => {
  it('enforces RBAC and tenant isolation for project and task operations', async () => {
    await waitForServices();

    const tenantA = `tenant-${randomUUID()}`;
    const tenantB = `tenant-${randomUUID()}`;
    const emailA = `projecta-${randomUUID()}@example.com`;
    const emailB = `projectb-${randomUUID()}@example.com`;

    const userA = await registerTenantUser({ email: emailA, password, tenantId: tenantA, roles: ['workflow_owner'] });
    const userB = await registerTenantUser({ email: emailB, password, tenantId: tenantB, roles: ['viewer'] });

    const createHeadersA = tenantHeaders(tenantA, userA.id, ['workflow-owner']);
    const projectResponse = await fetch(`${serviceUrls.project}/api/v1/projects`, {
      method: 'POST',
      headers: createHeadersA,
      body: JSON.stringify({ name: 'Tenant A Project', description: 'Owned by tenant A' })
    });
    expect(projectResponse.status).toBe(201);
    const project = await projectResponse.json();
    expect(project.tenantId).toBe(tenantA);

    const taskResponse = await fetch(`${serviceUrls.project}/api/v1/projects/${project.id}/tasks`, {
      method: 'POST',
      headers: createHeadersA,
      body: JSON.stringify({ title: 'Initial task', description: 'Task scoped to tenant A' })
    });
    expect(taskResponse.status).toBe(201);
    const task = await taskResponse.json();
    expect(task.projectId).toBe(project.id);

    const projectHeadersB = tenantHeaders(tenantB, userB.id, ['viewer']);
    const unauthorizedGetProject = await fetch(`${serviceUrls.project}/api/v1/projects/${project.id}`, {
      method: 'GET',
      headers: projectHeadersB
    });
    expect([403, 404]).toContain(unauthorizedGetProject.status);

    const unauthorizedTaskCreate = await fetch(`${serviceUrls.project}/api/v1/projects/${project.id}/tasks`, {
      method: 'POST',
      headers: tenantHeaders(tenantA, userA.id, []),
      body: JSON.stringify({ title: 'Unauthorized task' })
    });
    expect(unauthorizedTaskCreate.status).toBe(403);
  });
});
