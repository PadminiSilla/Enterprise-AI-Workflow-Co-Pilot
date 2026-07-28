import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import client from "prom-client";

export const metrics = {
  registry: new client.Registry(),
  registrationsTotal: undefined as unknown as client.Counter<string>,
  resolutionsTotal: undefined as unknown as client.Counter<string>,
  heartbeatsTotal: undefined as unknown as client.Counter<string>,
  requestDuration: undefined as unknown as client.Histogram<string>
};

export const registerMetrics = fp(async function registerMetrics(app: FastifyInstance) {
  client.collectDefaultMetrics({ register: metrics.registry, prefix: "agent_registry_" });

  metrics.registrationsTotal = new client.Counter({
    name: "agent_registry_registrations_total",
    help: "Total agent registrations",
    labelNames: ["kind"],
    registers: [metrics.registry]
  });

  metrics.resolutionsTotal = new client.Counter({
    name: "agent_registry_resolutions_total",
    help: "Total routing resolutions",
    labelNames: ["status"],
    registers: [metrics.registry]
  });

  metrics.heartbeatsTotal = new client.Counter({
    name: "agent_registry_heartbeats_total",
    help: "Total heartbeat requests",
    labelNames: ["state"],
    registers: [metrics.registry]
  });

  metrics.requestDuration = new client.Histogram({
    name: "agent_registry_http_request_duration_seconds",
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
