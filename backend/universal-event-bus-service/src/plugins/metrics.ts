import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import client from "prom-client";

export const metrics = {
  registry: new client.Registry(),
  publishedTotal: undefined as unknown as client.Counter<string>,
  subscriptionsTotal: undefined as unknown as client.Counter<string>,
  requestDuration: undefined as unknown as client.Histogram<string>
};

export const registerMetrics = fp(async function registerMetrics(app: FastifyInstance) {
  client.collectDefaultMetrics({ register: metrics.registry, prefix: "universal_event_bus_" });

  metrics.publishedTotal = new client.Counter({
    name: "universal_event_bus_published_total",
    help: "Total published events",
    labelNames: ["tenant_id", "type", "priority"],
    registers: [metrics.registry]
  });

  metrics.subscriptionsTotal = new client.Counter({
    name: "universal_event_bus_subscriptions_total",
    help: "Total event subscriptions",
    labelNames: ["tenant_id", "mode"],
    registers: [metrics.registry]
  });

  metrics.requestDuration = new client.Histogram({
    name: "universal_event_bus_http_request_duration_seconds",
    help: "HTTP request latency in seconds",
    labelNames: ["method", "route", "status_code"],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [metrics.registry]
  });

  app.addHook("onRequest", async (request) => {
    request.metricsEndTimer = metrics.requestDuration.startTimer({
      method: request.method,
      route: request.url,
      status_code: "unknown"
    });
  });

  app.addHook("onResponse", async (request, reply) => {
    request.metricsEndTimer?.({ status_code: reply.statusCode.toString() });
  });

  app.get("/metrics", async (_request, reply) => {
    reply.header("content-type", metrics.registry.contentType);
    return metrics.registry.metrics();
  });
});

declare module "fastify" {
  interface FastifyRequest {
    metricsEndTimer?: (labels?: Record<string, string>) => number;
  }
}
