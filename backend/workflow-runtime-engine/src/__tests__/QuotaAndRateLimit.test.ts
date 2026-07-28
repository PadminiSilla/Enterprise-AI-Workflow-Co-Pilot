import Fastify from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RuntimeGovernance } from "../governance/RuntimeGovernance";
import type { ExecuteRequest } from "../schemas/runtimeSchemas";

const workflow = {
  workflowId: "wf-quota-test",
  name: "Quota Test Workflow",
  version: "1.0.0",
  metadata: { estimatedCost: 5 },
  steps: [
    {
      id: "agent",
      name: "Agent",
      type: "agent" as const,
      dependencies: [],
      next: [],
      config: { capabilities: ["agent:invoke"] },
      metadata: {},
      retryPolicy: { maxAttempts: 1, backoffMs: 0, strategy: "fixed" as const, retryableErrors: ["Error"] },
      timeout: { timeoutMs: 1000 },
      rollback: { enabled: true, strategy: "checkpoint" as const }
    }
  ],
  execution: { entrypoints: ["agent"], ordering: ["agent"] }
};

function buildRequest(overrides: Partial<ExecuteRequest> = {}): ExecuteRequest {
  return {
    workflow,
    input: {},
    tenantId: "tenant-rt-q",
    mode: "inline",
    governance: { costCeiling: 100, executionQuota: 2, allowedAgentCapabilities: ["agent:invoke"] },
    ...overrides
  };
}

describe("Runtime quota and API request controls", () => {
  it("enforces tenant workflow execution quotas and state transitions", () => {
    const governance = new RuntimeGovernance();
    const request = buildRequest();

    governance.recordStart(request.tenantId);
    governance.recordStart(request.tenantId);

    expect(() => governance.authorizeStart(request)).toThrow("Tenant execution quota exceeded.");

    governance.recordEnd(request.tenantId);
    expect(() => governance.authorizeStart(request)).not.toThrow();
  });

  it("enforces runtime API request rate limits per tenant", async () => {
    process.env.RATE_LIMIT_MAX = "2";
    process.env.RATE_LIMIT_WINDOW_MS = "60000";
    vi.resetModules();

    const { registerSecurity } = await import("../plugins/security");
    const app = Fastify();
    await registerSecurity(app);

    app.get("/health", async () => ({ status: "ok" }));
    await app.ready();

    const tenantHeaders = { "x-tenant-id": "tenant-rate-test" };
    const first = await app.inject({ method: "GET", url: "/health", headers: tenantHeaders });
    const second = await app.inject({ method: "GET", url: "/health", headers: tenantHeaders });
    const third = await app.inject({ method: "GET", url: "/health", headers: tenantHeaders });

    expect(first.statusCode).toBe(200);
    expect(second.statusCode).toBe(200);
    expect(third.statusCode).toBe(429);

    await app.close();
  });
});
