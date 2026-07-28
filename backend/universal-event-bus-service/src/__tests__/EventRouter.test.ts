import { describe, expect, it } from "vitest";
import { EventRouter } from "../events/EventRouter";
import { eventQuerySchema, publishEventSchema, subscribeSchema } from "../schemas/eventSchemas";
import type { PlatformEvent, Subscription } from "../types/event";

const event: PlatformEvent = {
  id: "evt_1",
  type: "workflow.started",
  source: "workflow-runtime-engine",
  tenantId: "tenant-a",
  correlationId: "corr_1",
  priority: "normal",
  payload: {},
  metadata: {},
  trace: { traceId: "trace", spanId: "span", sampled: true },
  sequence: 1,
  occurredAt: new Date().toISOString(),
  receivedAt: new Date().toISOString()
};

const subscription: Subscription = {
  subscriptionId: "sub_1",
  tenantId: "tenant-a",
  filters: { type: "workflow.started" },
  delivery: { mode: "websocket" },
  createdAt: new Date().toISOString()
};

describe("EventRouter", () => {
  it("matches tenant and event filters", () => {
    expect(new EventRouter().matches(event, subscription)).toBe(true);
  });

  it("rejects cross-tenant events", () => {
    expect(new EventRouter().matches(event, { ...subscription, tenantId: "tenant-b" })).toBe(false);
  });

  it("requires tenant context for publish, subscribe, and query schemas", () => {
    expect(() => publishEventSchema.parse({ type: "workflow.started", source: "test" })).toThrow();
    expect(() => subscribeSchema.parse({})).toThrow();
    expect(() => eventQuerySchema.parse({ limit: 10 })).toThrow();
  });
});
