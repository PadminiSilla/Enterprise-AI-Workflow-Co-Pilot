import Fastify from "fastify";
import client from "prom-client";
import { describe, expect, it } from "vitest";
import { registerMetrics, metrics } from "../plugins/metrics";

describe("Event bus cost attribution metrics", () => {
  it("records tenant-labeled published events and exposes them via metrics", async () => {
    client.register.clear();
    metrics.registry.clear();
    const app = Fastify();
    await registerMetrics(app);

    metrics.publishedTotal.inc({ tenant_id: "tenant-event", type: "workflow.completed", priority: "high" });
    const response = await app.inject({ method: "GET", url: "/metrics" });

    expect(response.statusCode).toBe(200);
    expect(response.payload).toContain('tenant_id="tenant-event"');
    expect(response.payload).toContain('type="workflow.completed"');
    expect(response.payload).toContain('priority="high"');

    await app.close();
  });

  it("tracks subscription counts per tenant for event bus billing attribution", async () => {
    client.register.clear();
    metrics.registry.clear();
    const app = Fastify();
    await registerMetrics(app);

    metrics.subscriptionsTotal.inc({ tenant_id: "tenant-event", mode: "websocket" });
    const response = await app.inject({ method: "GET", url: "/metrics" });

    expect(response.statusCode).toBe(200);
    expect(response.payload).toContain('tenant_id="tenant-event"');
    expect(response.payload).toContain('mode="websocket"');

    await app.close();
  });
});
