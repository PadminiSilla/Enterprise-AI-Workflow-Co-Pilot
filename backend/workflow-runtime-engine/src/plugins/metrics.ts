import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import client from "prom-client";

export const metrics = {
  registry: new client.Registry(),
  executionsTotal: undefined as unknown as client.Counter<string>,
  stepTotal: undefined as unknown as client.Counter<string>,
  requestDuration: undefined as unknown as client.Histogram<string>
};

export const registerMetrics = fp(async function registerMetrics(app: FastifyInstance) {
  client.collectDefaultMetrics({ register: metrics.registry, prefix: "workflow_runtime_" });

  metrics.executionsTotal = new client.Counter({
    name: "workflow_runtime_executions_total",
    help: "Total workflow executions",
    labelNames: ["tenantId", "status"],
    registers: [metrics.registry]
  });

  metrics.stepTotal = new client.Counter({
    name: "workflow_runtime_steps_total",
    help: "Total step lifecycle events",
    labelNames: ["tenantId", "type"],
    registers: [metrics.registry]
  });

  metrics.requestDuration = new client.Histogram({
    name: "workflow_runtime_http_request_duration_seconds",
    help: "HTTP request latency in seconds",
    labelNames: ["tenantId", "method", "route", "status_code"],
    buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [metrics.registry]
  });

  app.addHook("onRequest", async (request) => {
    request.metricsEndTimer = metrics.requestDuration.startTimer({
      tenantId: String(request.headers["x-tenant-id"] ?? "unknown"),
      method: request.method,
      route: request.url,
      status_code: "unknown"
    });
  });

  app.addHook("onResponse", async (request, reply) => {
    request.metricsEndTimer?.({
      tenantId: String(request.headers["x-tenant-id"] ?? "unknown"),
      status_code: reply.statusCode.toString()
    });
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
