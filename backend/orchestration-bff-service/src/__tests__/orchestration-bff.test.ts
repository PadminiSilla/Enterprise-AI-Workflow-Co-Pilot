import { describe, expect, it } from "vitest";
import { CrossServiceCache } from "../cache/CrossServiceCache";
import { buildServer } from "../index";

describe("orchestration-bff-service", () => {
  it("returns a tenant-aware workspace overview", async () => {
    const app = await buildServer({ cache: new CrossServiceCache({ disabled: true }) });
    const response = await app.inject({
      method: "GET",
      url: "/workspace/overview",
      headers: { "x-tenant-id": "tenant-test", "x-user-id": "user-1", "x-user-roles": "Platform Administrator" }
    });

    expect(response.statusCode).toBe(200);
    const payload = response.json();
    expect(payload.tenant.id).toBe("tenant-test");
    expect(payload.workflows[0].graph.nodes.length).toBeGreaterThan(0);
    await app.close();
  });

  it("hydrates workflow full context", async () => {
    const app = await buildServer({ cache: new CrossServiceCache({ disabled: true }) });
    const response = await app.inject({
      method: "GET",
      url: "/workflow/customer-resolution/full-context",
      headers: { "x-tenant-id": "tenant-test", "x-user-id": "user-1" }
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().workflowId).toBe("customer-resolution");
    await app.close();
  });

  it("streams copilot server-sent events", async () => {
    const app = await buildServer({ cache: new CrossServiceCache({ disabled: true }) });
    const response = await app.inject({
      method: "POST",
      url: "/stream/copilot",
      headers: { "x-tenant-id": "tenant-test", "x-user-id": "user-1" },
      payload: { sessionId: "session-1", message: "Diagnose workflow", mode: "debug", workflowId: "customer-resolution" }
    });

    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("event: chunk");
    expect(response.body).toContain("event: done");
    await app.close();
  });

  it("rejects requests missing tenant context", async () => {
    const app = await buildServer({ cache: new CrossServiceCache({ disabled: true }) });
    const response = await app.inject({
      method: "GET",
      url: "/workspace/overview",
      headers: { "x-user-id": "user-1" }
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("MISSING_TENANT_CONTEXT");
    await app.close();
  });

  it("caches produced values", async () => {
    const cache = new CrossServiceCache({ disabled: true });
    let calls = 0;
    const value = await cache.getOrSet("key", async () => {
      calls += 1;
      return { ok: true };
    });
    const cached = await cache.getOrSet("key", async () => {
      calls += 1;
      return { ok: false };
    });

    expect(value).toEqual({ ok: true });
    expect(cached).toEqual({ ok: true });
    expect(calls).toBe(1);
  });
});
