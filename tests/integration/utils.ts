import { randomUUID } from 'crypto';
import { Queue } from 'bullmq';

export const serviceUrls = {
  auth: 'http://localhost:8101',
  user: 'http://localhost:8111',
  workflow: 'http://localhost:8103',
  orchestration: 'http://localhost:8104',
  orchestratorAgent: 'http://localhost:8120',
  diagram: 'http://localhost:8112',
  project: 'http://localhost:8106',
  analytics: 'http://localhost:8109',
  apiGateway: 'http://localhost:8080'
};

export function jsonHeaders(headers: Record<string, string> = {}) {
  return { 'content-type': 'application/json', ...headers };
}

export function tenantHeaders(tenantId: string, userId: string, roles: string[]) {
  return jsonHeaders({
    'x-tenant-id': tenantId,
    'x-user-id': userId,
    'x-user-roles': roles.join(','),
    'x-correlation-id': randomUUID()
  });
}

export async function waitForUrl(url: string, timeout = 60000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { method: 'GET' });
      if (response.ok || response.status === 404) return;
    } catch (error) {
      // ignore until ready
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

export async function waitForServices() {
  await Promise.all([
    waitForUrl(`${serviceUrls.auth}/api/v1/auth/policies`),
    waitForUrl(`${serviceUrls.user}/health`),
    waitForUrl(`${serviceUrls.workflow}/health`),
    waitForUrl(`${serviceUrls.orchestration}/health`),
    waitForUrl(`${serviceUrls.orchestratorAgent}/health`),
    waitForUrl(`${serviceUrls.diagram}/metrics`),
    waitForUrl(`${serviceUrls.project}/api/v1/projects`),
    waitForUrl(`${serviceUrls.analytics}/api/v1/analytics/kpis`),
    waitForUrl(`${serviceUrls.apiGateway}/health`)
  ]);
}

export async function registerTenantUser(options: {
  email: string;
  password: string;
  tenantId: string;
  roles?: string[];
}) {
  const response = await fetch(`${serviceUrls.auth}/api/v1/auth/register`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({
      email: options.email,
      password: options.password,
      tenantId: options.tenantId,
      roles: options.roles || ['workflow_owner']
    })
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`registerTenantUser failed: ${JSON.stringify(body)}`);
  }
  return body.user;
}

export async function loginUser(email: string, password: string) {
  const response = await fetch(`${serviceUrls.auth}/api/v1/auth/login`, {
    method: 'POST',
    headers: jsonHeaders(),
    body: JSON.stringify({ email, password })
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`loginUser failed: ${JSON.stringify(body)}`);
  }
  return body;
}

export async function parseMetrics(metricsText: string) {
  const metrics: Record<string, number[]> = {};
  for (const line of metricsText.split('\n')) {
    if (!line || line.startsWith('#')) continue;
    const [name, value] = line.split(' ');
    const v = Number(value);
    if (!Number.isNaN(v)) {
      metrics[name] = metrics[name] || [];
      metrics[name].push(v);
    }
  }
  return metrics;
}

export async function collectSseEvents(url: string, options: { headers: Record<string, string>; body: unknown }, timeout = 20000) {
  const response = await fetch(url, {
    method: 'POST',
    headers: options.headers,
    body: JSON.stringify(options.body)
  });

  if (!response.body) {
    throw new Error('SSE response has no body');
  }

  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let buffer = '';
  const events: Array<{ event: string; data: any }> = [];
  const startedAt = Date.now();

  while (true) {
    if (Date.now() - startedAt > timeout) break;
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() ?? '';
    for (const chunk of chunks) {
      const lines = chunk.split('\n');
      const eventLine = lines.find((line) => line.startsWith('event:'));
      const dataLine = lines.find((line) => line.startsWith('data:'));
      if (eventLine && dataLine) {
        const event = eventLine.replace('event:', '').trim();
        const data = JSON.parse(dataLine.replace('data:', '').trim());
        events.push({ event, data });
        if (event === 'done') {
          reader.cancel();
          return events;
        }
      }
    }
  }

  return events;
}

export async function waitForJobState(queue: Queue, jobId: string, expectedStates: string[], timeout = 20000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const job = await queue.getJob(jobId);
    if (!job) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      continue;
    }
    const state = await job.getState();
    if (expectedStates.includes(state)) {
      return job;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Job ${jobId} did not reach expected state: ${expectedStates.join(', ')}`);
}
