import type { FastifyInstance } from "fastify";
import fp from "fastify-plugin";
import client from "prom-client";

export const metrics = {
  registry: new client.Registry(),
  memoriesStored: undefined as unknown as client.Counter<string>,
  searchesTotal: undefined as unknown as client.Counter<string>,
  requestDuration: undefined as unknown as client.Histogram<string>
};

export const registerMetrics = fp(async function registerMetrics(app: FastifyInstance) {
  client.collectDefaultMetrics({ register: metrics.registry, prefix: "ai_memory_" });
  metrics.memoriesStored = new client.Counter({ name: "ai_memory_stored_total", help: "Stored memories", labelNames: ["tenantId", "type"], registers: [metrics.registry] });
  metrics.searchesTotal = new client.Counter({ name: "ai_memory_searches_total", help: "Memory searches", labelNames: ["tenantId"], registers: [metrics.registry] });
  metrics.requestDuration = new client.Histogram({
    name: "ai_memory_http_request_duration_seconds",
    help: "HTTP request latency",
    labelNames: ["tenantId", "method", "route", "status_code"],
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
