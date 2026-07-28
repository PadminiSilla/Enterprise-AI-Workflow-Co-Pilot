import { randomUUID } from 'crypto';

export type PlatformServiceName =
  | 'apiGateway'
  | 'bff'
  | 'workflowRuntime'
  | 'eventBus'
  | 'memory'
  | 'marketplace'
  | 'authorization'
  | 'observability'
  | 'console';

export type PlatformUrls = Record<PlatformServiceName, string>;

export type TenantIdentity = {
  tenantId: string;
  workspaceId: string;
  userId: string;
  roles: string[];
};

export type HarnessRequest = {
  service: PlatformServiceName;
  path: string;
  method?: string;
  tenant?: TenantIdentity;
  body?: unknown;
  headers?: Record<string, string>;
};

export class PlatformHarness {
  constructor(private readonly urls: PlatformUrls = resolvePlatformUrls()) {}

  url(service: PlatformServiceName, path = '') {
    return new URL(path, this.urls[service]).toString();
  }

  tenant(overrides: Partial<TenantIdentity> = {}): TenantIdentity {
    return {
      tenantId: overrides.tenantId ?? `tenant-${randomUUID()}`,
      workspaceId: overrides.workspaceId ?? `workspace-${randomUUID()}`,
      userId: overrides.userId ?? `user-${randomUUID()}`,
      roles: overrides.roles ?? ['platform_admin', 'workflow_owner']
    };
  }

  headers(tenant?: TenantIdentity, headers: Record<string, string> = {}) {
    return {
      'content-type': 'application/json',
      'x-correlation-id': randomUUID(),
      ...(tenant
        ? {
            'x-tenant-id': tenant.tenantId,
            'x-workspace-id': tenant.workspaceId,
            'x-user-id': tenant.userId,
            'x-user-roles': tenant.roles.join(',')
          }
        : {}),
      ...headers
    };
  }

  async request<T = unknown>(request: HarnessRequest): Promise<{ status: number; body: T; headers: Headers }> {
    const response = await fetch(this.url(request.service, request.path), {
      method: request.method ?? 'GET',
      headers: this.headers(request.tenant, request.headers),
      body: request.body === undefined ? undefined : JSON.stringify(request.body)
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : undefined;
    return { status: response.status, body: body as T, headers: response.headers };
  }

  async waitForHealth(timeoutMs = 60000) {
    const checks: Array<[PlatformServiceName, string]> = [
      ['apiGateway', '/health'],
      ['bff', '/health'],
      ['workflowRuntime', '/health'],
      ['eventBus', '/health'],
      ['memory', '/health'],
      ['authorization', '/health'],
      ['observability', '/health']
    ];
    await Promise.all(checks.map(([service, path]) => waitForOk(this.url(service, path), timeoutMs)));
  }
}

export function resolvePlatformUrls(): PlatformUrls {
  return {
    apiGateway: process.env.E2E_API_GATEWAY_URL ?? 'http://127.0.0.1:8080',
    bff: process.env.E2E_BFF_URL ?? 'http://127.0.0.1:8090',
    workflowRuntime: process.env.E2E_WORKFLOW_RUNTIME_URL ?? 'http://127.0.0.1:8095',
    eventBus: process.env.E2E_EVENT_BUS_URL ?? 'http://127.0.0.1:8096',
    memory: process.env.E2E_MEMORY_URL ?? 'http://127.0.0.1:8097',
    marketplace: process.env.E2E_MARKETPLACE_URL ?? 'http://127.0.0.1:8090',
    authorization: process.env.E2E_AUTHORIZATION_URL ?? 'http://127.0.0.1:8099',
    observability: process.env.E2E_OBSERVABILITY_URL ?? 'http://127.0.0.1:4318',
    console: process.env.E2E_CONSOLE_URL ?? 'http://127.0.0.1:3000'
  };
}

export async function waitForOk(url: string, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`${url} returned ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Timed out waiting for ${url}: ${String(lastError)}`);
}
