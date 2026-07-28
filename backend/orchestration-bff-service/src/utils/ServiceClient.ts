import type { TenantContext } from "../types";

export class ServiceClient {
  constructor(private readonly baseUrl: string, private readonly serviceName: string) {}

  async get<T>(path: string, context: TenantContext): Promise<T> {
    return this.request<T>(path, { method: "GET" }, context);
  }

  async post<T>(path: string, body: unknown, context: TenantContext): Promise<T> {
    return this.request<T>(path, { method: "POST", body: JSON.stringify(body) }, context);
  }

  private async request<T>(path: string, init: RequestInit, context: TenantContext): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        "x-tenant-id": context.tenantId,
        "x-user-id": context.userId,
        "x-user-roles": context.roles.join(","),
        "x-correlation-id": context.correlationId
      },
      signal: AbortSignal.timeout(2500)
    });
    if (!response.ok) throw new Error(`${this.serviceName} responded ${response.status}`);
    const payload = await response.json();
    if (payload && typeof payload === "object" && "data" in payload) return payload.data as T;
    return payload as T;
  }
}
